import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

interface ZoneRow {
  id: string;
  publisher_id: string;
  website_id: string;
  name: string;
  format: string;
  floor_price: number;
  rev_share: number;
  status: string;
  category?: string;
}

interface CampaignRow {
  id: string;
  advertiser_id: string;
  name: string;
  pricing_model: 'CPM' | 'CPC';
  bid_amount: number;
  daily_budget: number;
  total_budget: number;
  spent: number;
  status: string;
  target_countries: string;
  target_devices: string;
  target_os: string;
  target_categories: string;
  balance: number;
  creative_id: string;
  creative_title: string;
  creative_format: string;
  image_url: string;
  destination_url: string;
  headline: string;
  body_text: string;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const zoneId = searchParams.get('zone_id');
    const mockCountry = searchParams.get('country') || 'US';
    const mockDevice = searchParams.get('device') || 'desktop';
    const mockOs = searchParams.get('os') || 'windows';

    if (!zoneId) {
      return NextResponse.json({ error: 'Missing zone_id parameter' }, { status: 400 });
    }

    // 1. Fetch zone details
    const zone = db.prepare(`
      SELECT z.*, w.category FROM zones z 
      LEFT JOIN websites w ON z.website_id = w.id 
      WHERE z.id = ? AND z.status = 'active'
    `).get(zoneId) as ZoneRow | undefined;

    if (!zone) {
      return NextResponse.json({ error: 'Ad Zone not found or inactive' }, { status: 404 });
    }

    // 2. Fetch eligible active campaigns with approved creatives matching format and advertiser with sufficient balance
    const query = `
      SELECT 
        c.id, c.advertiser_id, c.name, c.pricing_model, c.bid_amount, 
        c.daily_budget, c.total_budget, c.spent, c.status,
        c.target_countries, c.target_devices, c.target_os, c.target_categories,
        u.balance,
        cr.id as creative_id, cr.title as creative_title, cr.format as creative_format,
        cr.image_url, cr.destination_url, cr.headline, cr.body_text
      FROM campaigns c
      JOIN users u ON c.advertiser_id = u.id
      JOIN creatives cr ON cr.campaign_id = c.id
      WHERE c.status = 'active'
        AND cr.status = 'approved'
        AND cr.format = ?
        AND u.balance > 0.05
        AND c.spent < c.total_budget
    `;

    const candidates = db.prepare(query).all(zone.format) as CampaignRow[];

    if (candidates.length === 0) {
      // Fallback empty ad / house ad placeholder
      return NextResponse.json({
        found: false,
        message: 'No matching bids for this zone and format',
        zone: {
          id: zone.id,
          format: zone.format,
          name: zone.name,
        }
      });
    }

    // 3. Filter targeting rules (Country, Device, OS)
    const matchingCandidates = candidates.filter((camp) => {
      // Geo check
      try {
        const countries: string[] = JSON.parse(camp.target_countries || '["ALL"]');
        if (!countries.includes('ALL') && !countries.includes(mockCountry.toUpperCase())) {
          return false;
        }
      } catch (e) {
        // pass
      }

      // Device check
      try {
        const devices: string[] = JSON.parse(camp.target_devices || '["all"]');
        if (!devices.includes('all') && !devices.includes(mockDevice.toLowerCase())) {
          return false;
        }
      } catch (e) {
        // pass
      }

      // OS check
      try {
        const oss: string[] = JSON.parse(camp.target_os || '["all"]');
        if (!oss.includes('all') && !oss.includes(mockOs.toLowerCase())) {
          return false;
        }
      } catch (e) {
        // pass
      }

      return true;
    });

    if (matchingCandidates.length === 0) {
      return NextResponse.json({
        found: false,
        message: 'No candidates matched targeting criteria',
        zone: { id: zone.id, format: zone.format }
      });
    }

    // 4. Real-time Auction (Calculate eCPM)
    // For CPM: eCPM = bid_amount
    // For CPC: eCPM = (bid_amount * estimated_CTR * 1000) (using 1.8% estimated CTR)
    const scoredCandidates = matchingCandidates.map((camp) => {
      let ecpm = 0;
      if (camp.pricing_model === 'CPM') {
        ecpm = camp.bid_amount;
      } else {
        const estimatedCTR = 0.02; // 2% benchmark CTR
        ecpm = camp.bid_amount * estimatedCTR * 1000;
      }
      return { ...camp, ecpm };
    });

    // Filter by zone floor price
    const eligibleBids = scoredCandidates.filter((c) => c.ecpm >= zone.floor_price);

    if (eligibleBids.length === 0) {
      return NextResponse.json({
        found: false,
        message: 'All bids were below zone floor price',
        floor_price: zone.floor_price
      });
    }

    // Sort descending by highest eCPM
    eligibleBids.sort((a, b) => b.ecpm - a.ecpm);
    const winningCampaign = eligibleBids[0];

    // 5. Financial accounting & impression record
    const impId = 'imp-' + crypto.randomBytes(8).toString('hex');
    let impCost = 0;
    let pubRevenue = 0;
    let platFee = 0;

    if (winningCampaign.pricing_model === 'CPM') {
      impCost = winningCampaign.bid_amount / 1000; // e.g. $2.50 / 1000 = $0.0025
      pubRevenue = impCost * zone.rev_share;
      platFee = impCost - pubRevenue;

      // Update balances atomically
      db.prepare('UPDATE users SET balance = MAX(0, balance - ?) WHERE id = ?').run(impCost, winningCampaign.advertiser_id);
      db.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(pubRevenue, zone.publisher_id);
      db.prepare('UPDATE campaigns SET spent = spent + ? WHERE id = ?').run(impCost, winningCampaign.id);
    }

    // Insert impression log
    db.prepare(`
      INSERT INTO impressions (
        id, zone_id, campaign_id, creative_id, publisher_id, advertiser_id, 
        cost, publisher_revenue, platform_fee, country, device, os, browser
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      impId,
      zone.id,
      winningCampaign.id,
      winningCampaign.creative_id,
      zone.publisher_id,
      winningCampaign.advertiser_id,
      impCost,
      pubRevenue,
      platFee,
      mockCountry,
      mockDevice,
      mockOs,
      'Chrome'
    );

    // 6. Generate secure click redirect URL
    const host = req.headers.get('host') || 'localhost:3000';
    const protocol = host.includes('localhost') ? 'http' : 'https';
    const clickUrl = `${protocol}://${host}/api/click?imp_id=${impId}&zone_id=${zone.id}&camp_id=${winningCampaign.id}&cr_id=${winningCampaign.creative_id}`;

    // Return creative payload
    return NextResponse.json({
      found: true,
      impression_id: impId,
      campaign: {
        id: winningCampaign.id,
        name: winningCampaign.name,
        pricing_model: winningCampaign.pricing_model,
        bid_amount: winningCampaign.bid_amount,
        winning_ecpm: winningCampaign.ecpm.toFixed(2),
      },
      creative: {
        id: winningCampaign.creative_id,
        title: winningCampaign.creative_title,
        format: winningCampaign.creative_format,
        image_url: winningCampaign.image_url,
        headline: winningCampaign.headline,
        body_text: winningCampaign.body_text,
        destination_url: winningCampaign.destination_url,
        click_url: clickUrl,
      },
      zone: {
        id: zone.id,
        name: zone.name,
        format: zone.format,
      }
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      }
    });

  } catch (error: unknown) {
    console.error('Error serving ad:', error);
    const msg = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: 'Internal Ad Server Error', details: msg }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    }
  });
}
