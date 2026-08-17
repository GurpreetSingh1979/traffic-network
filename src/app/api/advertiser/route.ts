import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne, execute } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

// GET advertiser campaigns & summary
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const authSession = getAuthUserFromRequest(req);
    const advertiserId = authSession?.userId || searchParams.get('advertiser_id') || 'adv-01';

    // 1. User details & balance
    let user = await queryOne('SELECT id, name, email, role, balance, company FROM users WHERE id = ?', [advertiserId]);

    if (!user) {
      // Fallback to first advertiser if specified ID not found
      user = await queryOne("SELECT id, name, email, role, balance, company FROM users WHERE role = 'advertiser' LIMIT 1");
      if (!user) {
        return NextResponse.json({ error: 'Advertiser not found' }, { status: 404 });
      }
    }

    const activeAdvertiserId = user.id;

    // 2. Campaigns with creatives
    const campaigns = await query(`
      SELECT 
        c.*, 
        (SELECT COUNT(*) FROM impressions i WHERE i.campaign_id = c.id) as total_impressions,
        (SELECT COUNT(*) FROM clicks cl WHERE cl.campaign_id = c.id) as total_clicks
      FROM campaigns c 
      WHERE c.advertiser_id = ?
      ORDER BY c.created_at DESC
    `, [activeAdvertiserId]);

    // Fetch creatives for each campaign
    const campaignsWithCreatives = await Promise.all(
      campaigns.map(async (camp: any) => {
        const creatives = await query('SELECT * FROM creatives WHERE campaign_id = ?', [camp.id]);
        const totalImp = Number(camp.total_impressions || 0);
        const totalClk = Number(camp.total_clicks || 0);
        const spent = Number(camp.spent || 0);
        const bid = Number(camp.bid_amount || 0);

        const ctr = totalImp > 0 ? ((totalClk / totalImp) * 100).toFixed(2) : '0.00';
        const ecpm = totalImp > 0 ? ((spent / totalImp) * 1000).toFixed(2) : bid.toFixed(2);

        let parsedCountries = ['ALL'];
        let parsedDevices = ['all'];
        let parsedOs = ['all'];
        let parsedCategories = ['all'];

        try { parsedCountries = typeof camp.target_countries === 'string' ? JSON.parse(camp.target_countries) : camp.target_countries; } catch {}
        try { parsedDevices = typeof camp.target_devices === 'string' ? JSON.parse(camp.target_devices) : camp.target_devices; } catch {}
        try { parsedOs = typeof camp.target_os === 'string' ? JSON.parse(camp.target_os) : camp.target_os; } catch {}
        try { parsedCategories = typeof camp.target_categories === 'string' ? JSON.parse(camp.target_categories) : camp.target_categories; } catch {}

        return {
          ...camp,
          bid_amount: bid,
          daily_budget: Number(camp.daily_budget || 0),
          total_budget: Number(camp.total_budget || 0),
          spent: spent,
          total_impressions: totalImp,
          total_clicks: totalClk,
          target_countries: parsedCountries,
          target_devices: parsedDevices,
          target_os: parsedOs,
          target_categories: parsedCategories,
          creatives,
          ctr: `${ctr}%`,
          ecpm: `$${ecpm}`,
        };
      })
    );

    // 3. Overall stats
    const statsRow = await queryOne(`
      SELECT 
        COUNT(DISTINCT i.id) as total_impressions,
        COUNT(DISTINCT cl.id) as total_clicks,
        COALESCE(SUM(i.cost), 0) + COALESCE(SUM(cl.cost), 0) as total_spent
      FROM campaigns c
      LEFT JOIN impressions i ON i.campaign_id = c.id
      LEFT JOIN clicks cl ON cl.campaign_id = c.id
      WHERE c.advertiser_id = ?
    `, [activeAdvertiserId]);

    const totalImp = Number(statsRow?.total_impressions || 0);
    const totalClk = Number(statsRow?.total_clicks || 0);
    const totalSpent = Number(statsRow?.total_spent || 0);

    const overallCTR = totalImp > 0 ? ((totalClk / totalImp) * 100).toFixed(2) : '0.00';

    return NextResponse.json({
      user: {
        ...user,
        balance: Number(user.balance || 0),
      },
      stats: {
        total_impressions: totalImp,
        total_clicks: totalClk,
        total_spent: Number(totalSpent.toFixed(2)),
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
    const authSession = getAuthUserFromRequest(req);
    const body = await req.json();
    const { action } = body;

    const activeAdvertiserId = authSession?.userId || body.advertiser_id || 'adv-01';

    // Top-up wallet
    if (action === 'topup') {
      const { amount } = body;
      const parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return NextResponse.json({ error: 'Invalid deposit amount' }, { status: 400 });
      }

      await execute('UPDATE users SET balance = balance + ? WHERE id = ?', [parsedAmount, activeAdvertiserId]);
      await execute(`
        INSERT INTO transactions (id, user_id, type, amount, description) 
        VALUES (?, ?, 'deposit', ?, ?)
      `, ['tx-' + crypto.randomBytes(6).toString('hex'), activeAdvertiserId, parsedAmount, 'Wallet Top-Up via Card/Crypto']);

      return NextResponse.json({ success: true, message: `Deposited $${parsedAmount.toFixed(2)} successfully` });
    }

    // Create Campaign
    const {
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

    await execute(`
      INSERT INTO campaigns (
        id, advertiser_id, name, pricing_model, bid_amount, daily_budget, total_budget, spent, status,
        target_countries, target_devices, target_os, target_categories
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'active', ?, ?, ?, ?)
    `, [
      campaignId,
      activeAdvertiserId,
      name,
      pricing_model,
      parseFloat(bid_amount),
      parseFloat(daily_budget),
      parseFloat(total_budget),
      JSON.stringify(target_countries),
      JSON.stringify(target_devices),
      JSON.stringify(target_os),
      JSON.stringify(target_categories)
    ]);

    // Insert initial creative
    await execute(`
      INSERT INTO creatives (
        id, campaign_id, title, format, image_url, destination_url, headline, body_text, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'approved')
    `, [
      creativeId,
      campaignId,
      creative.title || `${name} Main Creative`,
      creative.format || 'banner_300x250',
      creative.image_url || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600&auto=format&fit=crop&q=80',
      creative.destination_url || 'https://example.com/special-offer',
      creative.headline || name,
      creative.body_text || 'Click here to discover exclusive deals.',
    ]);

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
      await execute('UPDATE campaigns SET status = ? WHERE id = ?', [status, campaign_id]);
    }

    if (bid_amount !== undefined) {
      await execute('UPDATE campaigns SET bid_amount = ? WHERE id = ?', [parseFloat(bid_amount), campaign_id]);
    }

    return NextResponse.json({ success: true, message: 'Campaign updated successfully' });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'Failed to update campaign' }, { status: 500 });
  }
}
