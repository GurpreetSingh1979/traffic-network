import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne, execute } from '@/lib/db';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Overall network metrics
    const stats = await queryOne(`
      SELECT 
        (SELECT COUNT(*) FROM impressions) as total_impressions,
        (SELECT COUNT(*) FROM clicks) as total_clicks,
        (SELECT COALESCE(SUM(cost), 0) FROM impressions) + (SELECT COALESCE(SUM(cost), 0) FROM clicks) as total_gross_spend,
        (SELECT COALESCE(SUM(publisher_revenue), 0) FROM impressions) + (SELECT COALESCE(SUM(publisher_revenue), 0) FROM clicks) as total_publisher_payouts,
        (SELECT COALESCE(SUM(platform_fee), 0) FROM impressions) as platform_profit,
        (SELECT COUNT(*) FROM campaigns WHERE status = 'active') as active_campaigns,
        (SELECT COUNT(*) FROM zones WHERE status = 'active') as active_zones,
        (SELECT COUNT(*) FROM users WHERE role = 'advertiser') as total_advertisers,
        (SELECT COUNT(*) FROM users WHERE role = 'publisher') as total_publishers
    `);

    // 2. Recent live impressions stream (last 20)
    const recentActivity = await query(`
      SELECT 
        i.id, i.created_at, i.cost, i.publisher_revenue, i.platform_fee,
        i.country, i.device, i.os,
        c.name as campaign_name,
        z.name as zone_name,
        z.format,
        u_adv.name as advertiser_name,
        u_pub.name as publisher_name
      FROM impressions i
      JOIN campaigns c ON i.campaign_id = c.id
      JOIN zones z ON i.zone_id = z.id
      JOIN users u_adv ON i.advertiser_id = u_adv.id
      JOIN users u_pub ON i.publisher_id = u_pub.id
      ORDER BY i.created_at DESC
      LIMIT 20
    `);

    // 3. Creatives queue
    const creatives = await query(`
      SELECT cr.*, c.name as campaign_name, u.name as advertiser_name
      FROM creatives cr
      JOIN campaigns c ON cr.campaign_id = c.id
      JOIN users u ON c.advertiser_id = u.id
      ORDER BY cr.created_at DESC
    `);

    return NextResponse.json({
      stats: {
        total_impressions: Number(stats?.total_impressions || 0),
        total_clicks: Number(stats?.total_clicks || 0),
        total_gross_spend: Number(Number(stats?.total_gross_spend || 0).toFixed(2)),
        total_publisher_payouts: Number(Number(stats?.total_publisher_payouts || 0).toFixed(2)),
        platform_profit: Number(Number(stats?.platform_profit || 0).toFixed(2)),
        active_campaigns: Number(stats?.active_campaigns || 0),
        active_zones: Number(stats?.active_zones || 0),
        total_advertisers: Number(stats?.total_advertisers || 0),
        total_publishers: Number(stats?.total_publishers || 0),
      },
      recent_activity: recentActivity,
      creatives,
    });
  } catch (error: unknown) {
    console.error('Admin API error:', error);
    return NextResponse.json({ error: 'Failed to fetch admin stats' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    // Action 1: Moderate Creative
    if (action === 'moderate_creative') {
      const { creative_id, status } = body; // 'approved' | 'rejected'
      if (!creative_id || !['approved', 'rejected'].includes(status)) {
        return NextResponse.json({ error: 'Invalid moderation payload' }, { status: 400 });
      }

      await execute('UPDATE creatives SET status = ? WHERE id = ?', [status, creative_id]);
      return NextResponse.json({ success: true, message: `Creative marked as ${status}` });
    }

    // Action 2: Traffic Generator Simulator (Simulates 25 ad requests)
    if (action === 'simulate_traffic') {
      const { count = 25 } = body;
      const zones = await query("SELECT id FROM zones WHERE status = 'active'") as { id: string }[];
      const countries = ['US', 'CA', 'GB', 'DE', 'AU', 'IN', 'FR', 'JP', 'BR'];
      const devices = ['desktop', 'mobile', 'tablet'];
      const oss = ['windows', 'macos', 'android', 'ios'];

      if (zones.length === 0) {
        return NextResponse.json({ error: 'No active zones to receive traffic' }, { status: 400 });
      }

      let simulatedCount = 0;
      for (let i = 0; i < Math.min(count, 100); i++) {
        const randomZone = zones[Math.floor(Math.random() * zones.length)];
        const randomCountry = countries[Math.floor(Math.random() * countries.length)];
        const randomDevice = devices[Math.floor(Math.random() * devices.length)];
        const randomOs = oss[Math.floor(Math.random() * oss.length)];

        // Find campaign
        const camp = await queryOne(`
          SELECT c.*, cr.id as creative_id, z.publisher_id, z.rev_share
          FROM campaigns c
          JOIN creatives cr ON cr.campaign_id = c.id
          JOIN zones z ON z.id = ?
          WHERE c.status = 'active' AND cr.status = 'approved' AND cr.format = z.format
          LIMIT 1
        `, [randomZone.id]);

        if (camp) {
          const cost = Number(camp.bid_amount || 1.5) / 1000;
          const pubRev = cost * Number(camp.rev_share || 0.70);
          const platFee = cost - pubRev;
          const impId = 'imp-sim-' + crypto.randomBytes(6).toString('hex');

          await execute(`
            INSERT INTO impressions (
              id, zone_id, campaign_id, creative_id, publisher_id, advertiser_id,
              cost, publisher_revenue, platform_fee, country, device, os, browser
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [
            impId,
            randomZone.id,
            camp.id,
            camp.creative_id,
            camp.publisher_id,
            camp.advertiser_id,
            cost,
            pubRev,
            platFee,
            randomCountry,
            randomDevice,
            randomOs,
            'Chrome'
          ]);

          // Update balances
          await execute('UPDATE users SET balance = CASE WHEN balance >= ? THEN balance - ? ELSE 0 END WHERE id = ?', [cost, cost, camp.advertiser_id]);
          await execute('UPDATE users SET balance = balance + ? WHERE id = ?', [pubRev, camp.publisher_id]);
          await execute('UPDATE campaigns SET spent = spent + ? WHERE id = ?', [cost, camp.id]);

          // 15% random click rate
          if (Math.random() < 0.15) {
            const clkCost = camp.pricing_model === 'CPC' ? Number(camp.bid_amount || 0.35) : 0;
            const clkPubRev = clkCost * 0.70;
            await execute(`
              INSERT INTO clicks (
                id, impression_id, zone_id, campaign_id, creative_id, publisher_id, advertiser_id, cost, publisher_revenue, ip, user_agent
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
              'clk-sim-' + crypto.randomBytes(6).toString('hex'),
              impId,
              randomZone.id,
              camp.id,
              camp.creative_id,
              camp.publisher_id,
              camp.advertiser_id,
              clkCost,
              clkPubRev,
              `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
              'Mozilla/5.0 Simulator'
            ]);
          }

          simulatedCount++;
        }
      }

      return NextResponse.json({
        success: true,
        message: `Successfully simulated ${simulatedCount} ad impressions & clicks across the network!`,
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: unknown) {
    console.error('Admin action error:', error);
    return NextResponse.json({ error: 'Failed to process admin action' }, { status: 500 });
  }
}
