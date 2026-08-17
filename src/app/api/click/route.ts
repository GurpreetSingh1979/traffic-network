import { NextRequest, NextResponse } from 'next/server';
import { queryOne, execute } from '@/lib/db';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const impId = searchParams.get('imp_id') || 'direct';
    const zoneId = searchParams.get('zone_id');
    const campId = searchParams.get('camp_id');
    const crId = searchParams.get('cr_id');

    if (!campId || !crId) {
      return NextResponse.json({ error: 'Invalid click tracking parameters' }, { status: 400 });
    }

    // 1. Fetch creative destination URL
    const creative = await queryOne(`
      SELECT cr.*, c.pricing_model, c.bid_amount, c.advertiser_id 
      FROM creatives cr
      JOIN campaigns c ON cr.campaign_id = c.id
      WHERE cr.id = ? AND c.id = ?
    `, [crId, campId]);

    if (!creative) {
      return NextResponse.json({ error: 'Creative or campaign not found' }, { status: 404 });
    }

    // 2. Fetch zone details if zone_id is present
    let publisherId = 'pub-01';
    let revShare = 0.70;
    if (zoneId) {
      const zone = await queryOne('SELECT publisher_id, rev_share FROM zones WHERE id = ?', [zoneId]);
      if (zone) {
        publisherId = zone.publisher_id;
        revShare = Number(zone.rev_share || 0.70);
      }
    }

    let clickCost = 0;
    let pubRevenue = 0;

    // 3. If campaign is CPC, charge the advertiser on click
    if (creative.pricing_model === 'CPC') {
      clickCost = Number(creative.bid_amount || 0.35);
      pubRevenue = clickCost * revShare;

      // Update balances
      await execute('UPDATE users SET balance = CASE WHEN balance >= ? THEN balance - ? ELSE 0 END WHERE id = ?', [clickCost, clickCost, creative.advertiser_id]);
      await execute('UPDATE users SET balance = balance + ? WHERE id = ?', [pubRevenue, publisherId]);
      await execute('UPDATE campaigns SET spent = spent + ? WHERE id = ?', [clickCost, campId]);
    }

    // 4. Log the click record
    const clickId = 'clk-' + crypto.randomBytes(8).toString('hex');
    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
    const userAgent = req.headers.get('user-agent') || 'Browser';

    await execute(`
      INSERT INTO clicks (
        id, impression_id, zone_id, campaign_id, creative_id, publisher_id, advertiser_id, cost, publisher_revenue, ip, user_agent
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      clickId,
      impId,
      zoneId || 'unknown',
      campId,
      crId,
      publisherId,
      creative.advertiser_id,
      clickCost,
      pubRevenue,
      ip,
      userAgent
    ]);

    // 5. Safe redirect
    const targetUrl = creative.destination_url.startsWith('http') 
      ? creative.destination_url 
      : 'https://' + creative.destination_url;

    return NextResponse.redirect(targetUrl, 302);

  } catch (error: unknown) {
    console.error('Click tracking error:', error);
    return NextResponse.json({ error: 'Click tracking redirect failed' }, { status: 500 });
  }
}
