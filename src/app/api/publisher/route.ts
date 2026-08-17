import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne, execute } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const authSession = getAuthUserFromRequest(req);
    const publisherId = authSession?.userId || searchParams.get('publisher_id') || 'pub-01';

    // 1. User & balance
    let user = await queryOne('SELECT id, name, email, role, balance, company FROM users WHERE id = ?', [publisherId]);

    if (!user) {
      user = await queryOne("SELECT id, name, email, role, balance, company FROM users WHERE role = 'publisher' LIMIT 1");
      if (!user) {
        return NextResponse.json({ error: 'Publisher not found' }, { status: 404 });
      }
    }

    const activePublisherId = user.id;

    // 2. Websites
    const websites = await query('SELECT * FROM websites WHERE publisher_id = ? ORDER BY created_at DESC', [activePublisherId]);

    // 3. Zones with real-time stats
    const zones = await query(`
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
    `, [activePublisherId]);

    // Calculate eCPM for each zone
    const enrichedZones = zones.map((zone: any) => {
      const rev = Number(zone.total_revenue || 0);
      const totalImp = Number(zone.total_impressions || 0);
      const totalClk = Number(zone.total_clicks || 0);
      const floor = Number(zone.floor_price || 0.25);

      const ecpm = totalImp > 0 
        ? ((rev / totalImp) * 1000).toFixed(2)
        : (floor * 1.5).toFixed(2);
      
      const ctr = totalImp > 0
        ? ((totalClk / totalImp) * 100).toFixed(2)
        : '0.00';

      return {
        ...zone,
        floor_price: floor,
        rev_share: Number(zone.rev_share || 0.7),
        total_impressions: totalImp,
        total_clicks: totalClk,
        total_revenue: rev.toFixed(2),
        ecpm: `$${ecpm}`,
        ctr: `${ctr}%`,
      };
    });

    // 4. Overall publisher metrics
    const statsRow = await queryOne(`
      SELECT 
        COUNT(DISTINCT i.id) as total_impressions,
        COUNT(DISTINCT cl.id) as total_clicks,
        COALESCE(SUM(i.publisher_revenue), 0) + COALESCE(SUM(cl.publisher_revenue), 0) as total_earnings
      FROM zones z
      LEFT JOIN impressions i ON i.zone_id = z.id
      LEFT JOIN clicks cl ON cl.zone_id = z.id
      WHERE z.publisher_id = ?
    `, [activePublisherId]);

    const totalImp = Number(statsRow?.total_impressions || 0);
    const totalClk = Number(statsRow?.total_clicks || 0);
    const totalEarnings = Number(statsRow?.total_earnings || 0);

    const overallEcpm = totalImp > 0
      ? ((totalEarnings / totalImp) * 1000).toFixed(2)
      : '1.20';

    return NextResponse.json({
      user: {
        ...user,
        balance: Number(user.balance || 0),
      },
      stats: {
        total_impressions: totalImp,
        total_clicks: totalClk,
        total_earnings: Number(totalEarnings.toFixed(2)),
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
    const authSession = getAuthUserFromRequest(req);
    const body = await req.json();
    const { action } = body;

    const activePublisherId = authSession?.userId || body.publisher_id || 'pub-01';

    // Action 1: Add Website
    if (action === 'add_website') {
      const { domain, category = 'tech' } = body;
      if (!domain) {
        return NextResponse.json({ error: 'Domain is required' }, { status: 400 });
      }

      const websiteId = 'web-' + crypto.randomBytes(6).toString('hex');
      await execute(`
        INSERT INTO websites (id, publisher_id, domain, category, status)
        VALUES (?, ?, ?, ?, 'active')
      `, [websiteId, activePublisherId, domain.replace(/^https?:\/\//, '').replace(/\/$/, ''), category]);

      return NextResponse.json({ success: true, website_id: websiteId, message: 'Website added successfully' });
    }

    // Action 2: Add Ad Zone
    if (action === 'create_zone') {
      const {
        website_id,
        name,
        format = 'banner_300x250',
        floor_price = 0.25,
      } = body;

      if (!website_id || !name) {
        return NextResponse.json({ error: 'Website and Zone Name are required' }, { status: 400 });
      }

      const zoneId = 'zone-' + crypto.randomBytes(6).toString('hex');
      await execute(`
        INSERT INTO zones (id, publisher_id, website_id, name, format, floor_price, rev_share, status)
        VALUES (?, ?, ?, ?, ?, ?, 0.70, 'active')
      `, [zoneId, activePublisherId, website_id, name, format, parseFloat(floor_price)]);

      return NextResponse.json({
        success: true,
        zone_id: zoneId,
        message: 'Ad Zone created successfully! Embed tag is ready.',
      });
    }

    // Action 3: Request Payout
    if (action === 'request_payout') {
      const { amount } = body;
      const parsedAmount = parseFloat(amount);

      const user = await queryOne('SELECT balance FROM users WHERE id = ?', [activePublisherId]);
      const currentBalance = Number(user?.balance || 0);

      if (!user || currentBalance < parsedAmount || parsedAmount < 20) {
        return NextResponse.json({ error: 'Insufficient balance or minimum payout is $20.00' }, { status: 400 });
      }

      await execute('UPDATE users SET balance = balance - ? WHERE id = ?', [parsedAmount, activePublisherId]);
      await execute(`
        INSERT INTO transactions (id, user_id, type, amount, description)
        VALUES (?, ?, 'payout', ?, ?)
      `, ['tx-' + crypto.randomBytes(6).toString('hex'), activePublisherId, parsedAmount, 'Publisher Payout via Wire/Crypto']);

      return NextResponse.json({ success: true, message: `Payout request of $${parsedAmount.toFixed(2)} processed!` });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: unknown) {
    console.error('Publisher API error:', error);
    return NextResponse.json({ error: 'Failed to execute publisher action' }, { status: 500 });
  }
}
