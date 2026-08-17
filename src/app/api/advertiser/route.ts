import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

// GET advertiser campaigns & summary
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const advertiserId = searchParams.get('advertiser_id') || 'adv-01';

    // 1. User details & balance
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(advertiserId) as {
      id: string;
      name: string;
      email: string;
      balance: number;
    } | undefined;

    if (!user) {
      return NextResponse.json({ error: 'Advertiser not found' }, { status: 404 });
    }

    // 2. Campaigns with creatives
    const campaigns = db.prepare(`
      SELECT 
        c.*, 
        (SELECT COUNT(*) FROM impressions i WHERE i.campaign_id = c.id) as total_impressions,
        (SELECT COUNT(*) FROM clicks cl WHERE cl.campaign_id = c.id) as total_clicks
      FROM campaigns c 
      WHERE c.advertiser_id = ?
      ORDER BY c.created_at DESC
    `).all(advertiserId) as any[];

    // Fetch creatives for each campaign
    const campaignsWithCreatives = campaigns.map((camp) => {
      const creatives = db.prepare('SELECT * FROM creatives WHERE campaign_id = ?').all(camp.id);
      const ctr = camp.total_impressions > 0 
        ? ((camp.total_clicks / camp.total_impressions) * 100).toFixed(2)
        : '0.00';
      const ecpm = camp.total_impressions > 0
        ? ((camp.spent / camp.total_impressions) * 1000).toFixed(2)
        : camp.bid_amount.toFixed(2);

      return {
        ...camp,
        target_countries: JSON.parse(camp.target_countries || '["ALL"]'),
        target_devices: JSON.parse(camp.target_devices || '["all"]'),
        target_os: JSON.parse(camp.target_os || '["all"]'),
        target_categories: JSON.parse(camp.target_categories || '["all"]'),
        creatives,
        ctr: `${ctr}%`,
        ecpm: `$${ecpm}`,
      };
    });

    // 3. Overall stats
    const stats = db.prepare(`
      SELECT 
        COUNT(DISTINCT i.id) as total_impressions,
        COUNT(DISTINCT cl.id) as total_clicks,
        COALESCE(SUM(i.cost), 0) + COALESCE(SUM(cl.cost), 0) as total_spent
      FROM campaigns c
      LEFT JOIN impressions i ON i.campaign_id = c.id
      LEFT JOIN clicks cl ON cl.campaign_id = c.id
      WHERE c.advertiser_id = ?
    `).get(advertiserId) as any;

    const overallCTR = stats.total_impressions > 0 
      ? ((stats.total_clicks / stats.total_impressions) * 100).toFixed(2)
      : '0.00';

    return NextResponse.json({
      user,
      stats: {
        total_impressions: stats.total_impressions || 0,
        total_clicks: stats.total_clicks || 0,
        total_spent: Number((stats.total_spent || 0).toFixed(2)),
        ctr: `${overallCTR}%`,
      },
      campaigns: campaignsWithCreatives,
    });
  } catch (error: unknown) {
    console.error('Error fetching advertiser data:', error);
    return NextResponse.json({ error: 'Failed to fetch advertiser data' }, { status: 500 });
  }
}

// POST create a new campaign with creative or top-up balance
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    // Top-up wallet
    if (action === 'topup') {
      const { advertiser_id, amount } = body;
      const parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return NextResponse.json({ error: 'Invalid deposit amount' }, { status: 400 });
      }

      db.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(parsedAmount, advertiser_id || 'adv-01');
      db.prepare(`
        INSERT INTO transactions (id, user_id, type, amount, description) 
        VALUES (?, ?, 'deposit', ?, ?)
      `).run('tx-' + crypto.randomBytes(6).toString('hex'), advertiser_id || 'adv-01', parsedAmount, 'Wallet Top-Up via Card/Crypto');

      return NextResponse.json({ success: true, message: `Deposited $${parsedAmount.toFixed(2)} successfully` });
    }

    // Create Campaign
    const {
      advertiser_id = 'adv-01',
      name,
      pricing_model = 'CPM',
      bid_amount = 1.50,
      daily_budget = 50.00,
      total_budget = 500.00,
      target_countries = ['ALL'],
      target_devices = ['all'],
      target_os = ['all'],
      target_categories = ['all'],
      creative = {}
    } = body;

    if (!name) {
      return NextResponse.json({ error: 'Campaign name is required' }, { status: 400 });
    }

    const campaignId = 'camp-' + crypto.randomBytes(6).toString('hex');
    const creativeId = 'cr-' + crypto.randomBytes(6).toString('hex');

    const insertCamp = db.prepare(`
      INSERT INTO campaigns (
        id, advertiser_id, name, pricing_model, bid_amount, daily_budget, total_budget, spent, status,
        target_countries, target_devices, target_os, target_categories
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'active', ?, ?, ?, ?)
    `);

    insertCamp.run(
      campaignId,
      advertiser_id,
      name,
      pricing_model,
      parseFloat(bid_amount),
      parseFloat(daily_budget),
      parseFloat(total_budget),
      JSON.stringify(target_countries),
      JSON.stringify(target_devices),
      JSON.stringify(target_os),
      JSON.stringify(target_categories)
    );

    // Insert initial creative
    const insertCreative = db.prepare(`
      INSERT INTO creatives (
        id, campaign_id, title, format, image_url, destination_url, headline, body_text, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'approved')
    `);

    insertCreative.run(
      creativeId,
      campaignId,
      creative.title || `${name} Main Creative`,
      creative.format || 'banner_300x250',
      creative.image_url || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600&auto=format&fit=crop&q=80',
      creative.destination_url || 'https://example.com/special-offer',
      creative.headline || name,
      creative.body_text || 'Click here to discover exclusive deals.',
    );

    return NextResponse.json({
      success: true,
      campaign_id: campaignId,
      creative_id: creativeId,
      message: 'Campaign created and launched successfully!'
    });

  } catch (error: unknown) {
    console.error('Error creating campaign:', error);
    return NextResponse.json({ error: 'Failed to create campaign' }, { status: 500 });
  }
}

// PATCH toggle campaign status or update bid
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { campaign_id, status, bid_amount } = body;

    if (!campaign_id) {
      return NextResponse.json({ error: 'Campaign ID required' }, { status: 400 });
    }

    if (status) {
      db.prepare('UPDATE campaigns SET status = ? WHERE id = ?').run(status, campaign_id);
    }

    if (bid_amount !== undefined) {
      db.prepare('UPDATE campaigns SET bid_amount = ? WHERE id = ?').run(parseFloat(bid_amount), campaign_id);
    }

    return NextResponse.json({ success: true, message: 'Campaign updated successfully' });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'Failed to update campaign' }, { status: 500 });
  }
}
