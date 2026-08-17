import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const publisherId = searchParams.get('publisher_id') || 'pub-01';

    // 1. User & balance
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(publisherId) as {
      id: string;
      name: string;
      email: string;
      balance: number;
    } | undefined;

    if (!user) {
      return NextResponse.json({ error: 'Publisher not found' }, { status: 404 });
    }

    // 2. Websites
    const websites = db.prepare('SELECT * FROM websites WHERE publisher_id = ? ORDER BY created_at DESC').all(publisherId);

    // 3. Zones with real-time stats
    const zones = db.prepare(`
      SELECT 
        z.*, 
        w.domain as website_domain,
        (SELECT COUNT(*) FROM impressions i WHERE i.zone_id = z.id) as total_impressions,
        (SELECT COUNT(*) FROM clicks cl WHERE cl.zone_id = z.id) as total_clicks,
        (SELECT COALESCE(SUM(i.publisher_revenue), 0) FROM impressions i WHERE i.zone_id = z.id) +
        (SELECT COALESCE(SUM(cl.publisher_revenue), 0) FROM clicks cl WHERE cl.zone_id = z.id) as total_revenue
      FROM zones z
      LEFT JOIN websites w ON z.website_id = w.id
      WHERE z.publisher_id = ?
      ORDER BY z.created_at DESC
    `).all(publisherId) as any[];

    // Calculate eCPM for each zone
    const enrichedZones = zones.map((zone) => {
      const rev = Number(zone.total_revenue || 0);
      const ecpm = zone.total_impressions > 0 
        ? ((rev / zone.total_impressions) * 1000).toFixed(2)
        : (zone.floor_price * 1.5).toFixed(2);
      
      const ctr = zone.total_impressions > 0
        ? ((zone.total_clicks / zone.total_impressions) * 100).toFixed(2)
        : '0.00';

      return {
        ...zone,
        total_revenue: rev.toFixed(2),
        ecpm: `$${ecpm}`,
        ctr: `${ctr}%`,
      };
    });

    // 4. Overall publisher metrics
    const stats = db.prepare(`
      SELECT 
        COUNT(DISTINCT i.id) as total_impressions,
        COUNT(DISTINCT cl.id) as total_clicks,
        COALESCE(SUM(i.publisher_revenue), 0) + COALESCE(SUM(cl.publisher_revenue), 0) as total_earnings
      FROM zones z
      LEFT JOIN impressions i ON i.zone_id = z.id
      LEFT JOIN clicks cl ON cl.zone_id = z.id
      WHERE z.publisher_id = ?
    `).get(publisherId) as any;

    const overallEcpm = stats.total_impressions > 0
      ? (((stats.total_earnings || 0) / stats.total_impressions) * 1000).toFixed(2)
      : '1.20';

    return NextResponse.json({
      user,
      stats: {
        total_impressions: stats.total_impressions || 0,
        total_clicks: stats.total_clicks || 0,
        total_earnings: Number((stats.total_earnings || 0).toFixed(2)),
        average_ecpm: `$${overallEcpm}`,
      },
      websites,
      zones: enrichedZones,
    });
  } catch (error: unknown) {
    console.error('Error fetching publisher data:', error);
    return NextResponse.json({ error: 'Failed to fetch publisher data' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    // Action 1: Add Website
    if (action === 'add_website') {
      const { publisher_id = 'pub-01', domain, category = 'tech' } = body;
      if (!domain) {
        return NextResponse.json({ error: 'Domain is required' }, { status: 400 });
      }

      const websiteId = 'web-' + crypto.randomBytes(6).toString('hex');
      db.prepare(`
        INSERT INTO websites (id, publisher_id, domain, category, status)
        VALUES (?, ?, ?, ?, 'active')
      `).run(websiteId, publisher_id, domain.replace(/^https?:\/\//, '').replace(/\/$/, ''), category);

      return NextResponse.json({ success: true, website_id: websiteId, message: 'Website added successfully' });
    }

    // Action 2: Add Ad Zone
    if (action === 'create_zone') {
      const {
        publisher_id = 'pub-01',
        website_id,
        name,
        format = 'banner_300x250',
        floor_price = 0.25,
      } = body;

      if (!website_id || !name) {
        return NextResponse.json({ error: 'Website and Zone Name are required' }, { status: 400 });
      }

      const zoneId = 'zone-' + crypto.randomBytes(6).toString('hex');
      db.prepare(`
        INSERT INTO zones (id, publisher_id, website_id, name, format, floor_price, rev_share, status)
        VALUES (?, ?, ?, ?, ?, ?, 0.70, 'active')
      `).run(zoneId, publisher_id, website_id, name, format, parseFloat(floor_price));

      return NextResponse.json({
        success: true,
        zone_id: zoneId,
        message: 'Ad Zone created successfully! Embed tag is ready.',
      });
    }

    // Action 3: Request Payout
    if (action === 'request_payout') {
      const { publisher_id = 'pub-01', amount } = body;
      const parsedAmount = parseFloat(amount);

      const user = db.prepare('SELECT balance FROM users WHERE id = ?').get(publisher_id) as { balance: number };
      if (!user || user.balance < parsedAmount || parsedAmount < 20) {
        return NextResponse.json({ error: 'Insufficient balance or minimum payout is $20.00' }, { status: 400 });
      }

      db.prepare('UPDATE users SET balance = balance - ? WHERE id = ?').run(parsedAmount, publisher_id);
      db.prepare(`
        INSERT INTO transactions (id, user_id, type, amount, description)
        VALUES (?, ?, 'payout', ?, ?)
      `).run('tx-' + crypto.randomBytes(6).toString('hex'), publisher_id, parsedAmount, 'Publisher Payout via Wire/Crypto');

      return NextResponse.json({ success: true, message: `Payout request of $${parsedAmount.toFixed(2)} processed!` });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: unknown) {
    console.error('Publisher API error:', error);
    return NextResponse.json({ error: 'Failed to execute publisher action' }, { status: 500 });
  }
}
