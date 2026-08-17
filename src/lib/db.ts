import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'traffic_network.db');

// Declare singleton in global scope for Next.js hot-reloading
declare global {
  // eslint-disable-next-line no-var
  var _adVortexDb: Database.Database | undefined;
}

function getDatabase(): Database.Database {
  if (!global._adVortexDb) {
    const db = new Database(dbPath, { timeout: 7000 });
    
    // Set busy timeout and WAL mode
    try {
      db.pragma('busy_timeout = 5000');
      db.pragma('journal_mode = WAL');
    } catch (e) {
      // Ignore if already set in concurrent worker
    }

    // Initialize tables
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('advertiser', 'publisher', 'admin')),
        balance REAL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS websites (
        id TEXT PRIMARY KEY,
        publisher_id TEXT NOT NULL,
        domain TEXT NOT NULL,
        category TEXT DEFAULT 'general',
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(publisher_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS zones (
        id TEXT PRIMARY KEY,
        publisher_id TEXT NOT NULL,
        website_id TEXT NOT NULL,
        name TEXT NOT NULL,
        format TEXT NOT NULL,
        floor_price REAL DEFAULT 0.10,
        rev_share REAL DEFAULT 0.70,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(publisher_id) REFERENCES users(id),
        FOREIGN KEY(website_id) REFERENCES websites(id)
      );

      CREATE TABLE IF NOT EXISTS campaigns (
        id TEXT PRIMARY KEY,
        advertiser_id TEXT NOT NULL,
        name TEXT NOT NULL,
        pricing_model TEXT NOT NULL CHECK(pricing_model IN ('CPM', 'CPC')),
        bid_amount REAL NOT NULL,
        daily_budget REAL DEFAULT 50.00,
        total_budget REAL DEFAULT 500.00,
        spent REAL DEFAULT 0,
        status TEXT DEFAULT 'active' CHECK(status IN ('active', 'paused', 'out_of_budget', 'pending_approval', 'rejected')),
        target_countries TEXT DEFAULT '["ALL"]',
        target_devices TEXT DEFAULT '["all"]',
        target_os TEXT DEFAULT '["all"]',
        target_categories TEXT DEFAULT '["all"]',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(advertiser_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS creatives (
        id TEXT PRIMARY KEY,
        campaign_id TEXT NOT NULL,
        title TEXT NOT NULL,
        format TEXT NOT NULL,
        image_url TEXT,
        destination_url TEXT NOT NULL,
        headline TEXT,
        body_text TEXT,
        status TEXT DEFAULT 'approved' CHECK(status IN ('approved', 'pending', 'rejected')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(campaign_id) REFERENCES campaigns(id)
      );

      CREATE TABLE IF NOT EXISTS impressions (
        id TEXT PRIMARY KEY,
        zone_id TEXT NOT NULL,
        campaign_id TEXT NOT NULL,
        creative_id TEXT NOT NULL,
        publisher_id TEXT NOT NULL,
        advertiser_id TEXT NOT NULL,
        cost REAL NOT NULL,
        publisher_revenue REAL NOT NULL,
        platform_fee REAL NOT NULL,
        ip TEXT,
        country TEXT DEFAULT 'US',
        device TEXT DEFAULT 'desktop',
        os TEXT DEFAULT 'windows',
        browser TEXT DEFAULT 'chrome',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS clicks (
        id TEXT PRIMARY KEY,
        impression_id TEXT NOT NULL,
        zone_id TEXT NOT NULL,
        campaign_id TEXT NOT NULL,
        creative_id TEXT NOT NULL,
        publisher_id TEXT NOT NULL,
        advertiser_id TEXT NOT NULL,
        cost REAL DEFAULT 0,
        publisher_revenue REAL DEFAULT 0,
        ip TEXT,
        user_agent TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('deposit', 'spend', 'payout', 'earning')),
        amount REAL NOT NULL,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Seed default data if database is empty
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };

    if (userCount.count === 0) {
      // 1. Users
      const insertUser = db.prepare(`
        INSERT INTO users (id, name, email, role, balance) VALUES (?, ?, ?, ?, ?)
      `);

      insertUser.run('adv-01', 'Apex Media Group (Advertiser)', 'advertiser@apexmedia.com', 'advertiser', 450.00);
      insertUser.run('adv-02', 'CyberGuard VPN', 'marketing@cyberguard.io', 'advertiser', 320.00);
      insertUser.run('pub-01', 'ViralStreams & Tech Blog (Publisher)', 'owner@viralstreams.net', 'publisher', 184.60);
      insertUser.run('pub-02', 'GameZone Central', 'contact@gamezonecentral.com', 'publisher', 95.20);
      insertUser.run('adm-01', 'Global Network Administrator', 'admin@advortex.io', 'admin', 0.00);

      // 2. Websites
      const insertWebsite = db.prepare(`
        INSERT INTO websites (id, publisher_id, domain, category, status) VALUES (?, ?, ?, ?, ?)
      `);
      insertWebsite.run('web-01', 'pub-01', 'viralstreams.net', 'entertainment', 'active');
      insertWebsite.run('web-02', 'pub-01', 'techreviewhub.org', 'tech', 'active');
      insertWebsite.run('web-03', 'pub-02', 'gamezonecentral.com', 'gaming', 'active');

      // 3. Zones
      const insertZone = db.prepare(`
        INSERT INTO zones (id, publisher_id, website_id, name, format, floor_price, rev_share, status) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      insertZone.run('zone-300x250', 'pub-01', 'web-01', 'Sidebar Medium Rectangle', 'banner_300x250', 0.30, 0.70, 'active');
      insertZone.run('zone-728x90', 'pub-01', 'web-01', 'Top Header Leaderboard', 'banner_728x90', 0.50, 0.70, 'active');
      insertZone.run('zone-160x600', 'pub-01', 'web-01', 'Right Skyscraper Tower', 'banner_160x600', 0.40, 0.70, 'active');
      insertZone.run('zone-300x100', 'pub-01', 'web-01', 'Mobile Anchor Banner', 'banner_300x100', 0.25, 0.70, 'active');
      insertZone.run('zone-popunder', 'pub-01', 'web-01', 'Desktop & Mobile Popunder', 'popunder', 1.00, 0.75, 'active');
      insertZone.run('zone-native', 'pub-01', 'web-02', 'In-Feed Native Recommendation', 'native', 0.35, 0.70, 'active');

      // 4. Campaigns
      const insertCampaign = db.prepare(`
        INSERT INTO campaigns (id, advertiser_id, name, pricing_model, bid_amount, daily_budget, total_budget, spent, status, target_countries, target_devices, target_os, target_categories)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      insertCampaign.run(
        'camp-01',
        'adv-02',
        'CyberGuard VPN - Global Privacy Deal',
        'CPM',
        2.40,
        100.00,
        1000.00,
        45.80,
        'active',
        JSON.stringify(['US', 'CA', 'GB', 'DE', 'AU', 'IN']),
        JSON.stringify(['desktop', 'mobile']),
        JSON.stringify(['all']),
        JSON.stringify(['tech', 'entertainment', 'gaming'])
      );

      insertCampaign.run(
        'camp-02',
        'adv-01',
        'Mythic Heroes: RPG MMO Browser Game',
        'CPC',
        0.35,
        75.00,
        800.00,
        28.50,
        'active',
        JSON.stringify(['ALL']),
        JSON.stringify(['all']),
        JSON.stringify(['all']),
        JSON.stringify(['gaming', 'entertainment'])
      );

      insertCampaign.run(
        'camp-03',
        'adv-01',
        'PulseTrade: Fast Crypto Exchange',
        'CPM',
        3.10,
        150.00,
        1500.00,
        89.20,
        'active',
        JSON.stringify(['US', 'CA', 'GB', 'DE']),
        JSON.stringify(['desktop']),
        JSON.stringify(['windows', 'macos']),
        JSON.stringify(['tech', 'general'])
      );

      // 5. Creatives
      const insertCreative = db.prepare(`
        INSERT INTO creatives (id, campaign_id, title, format, image_url, destination_url, headline, body_text, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      // Creatives for CyberGuard VPN
      insertCreative.run(
        'cr-01',
        'camp-01',
        'CyberGuard 300x250 Shield Banner',
        'banner_300x250',
        'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=600&auto=format&fit=crop&q=80',
        'https://cyberguard.io/special-deal?ref=advortex',
        'Protect Your Privacy Online - 82% Off Today',
        'Military-grade encryption, ultra-fast speeds, zero logs.',
        'approved'
      );

      insertCreative.run(
        'cr-02',
        'camp-01',
        'CyberGuard 728x90 Header Banner',
        'banner_728x90',
        'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=900&auto=format&fit=crop&q=80',
        'https://cyberguard.io/leaderboard-promo?ref=advortex',
        'Secure 10 Devices with 1 Subscription',
        'Unlimited bandwidth and global servers in 94 countries.',
        'approved'
      );

      insertCreative.run(
        'cr-03',
        'camp-01',
        'CyberGuard 160x600 Tower Banner',
        'banner_160x600',
        'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=400&auto=format&fit=crop&q=80',
        'https://cyberguard.io/skyscraper-promo?ref=advortex',
        'Browse Without Limits',
        'Bypass Geo-restrictions with Ultra Fast VPN.',
        'approved'
      );

      insertCreative.run(
        'cr-04',
        'camp-01',
        'CyberGuard Popunder Page',
        'popunder',
        '',
        'https://cyberguard.io/landing/vpn-deal?ref=advortex_pop',
        'Exclusive Flash Deal: Get 3 Months Free',
        'Don’t browse unprotected.',
        'approved'
      );

      // Creatives for Mythic Heroes
      insertCreative.run(
        'cr-05',
        'camp-02',
        'Mythic Heroes 300x250 Battle Banner',
        'banner_300x250',
        'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=600&auto=format&fit=crop&q=80',
        'https://mythicheroesgame.com/play-now?aff=advortex',
        'Play Free In Your Browser - No Download Required',
        'Build your army, conquer dragons, and dominate the realm.',
        'approved'
      );

      insertCreative.run(
        'cr-06',
        'camp-02',
        'Mythic Heroes 728x90 Leaderboard',
        'banner_728x90',
        'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=900&auto=format&fit=crop&q=80',
        'https://mythicheroesgame.com/play-now?aff=advortex',
        'Join Over 5,000,000 Online Players Today',
        'Claim 50 Free Summons in Epic Fantasy RPG.',
        'approved'
      );

      insertCreative.run(
        'cr-07',
        'camp-02',
        'Mythic Heroes Native Widget',
        'native',
        'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=600&auto=format&fit=crop&q=80',
        'https://mythicheroesgame.com/native?aff=advortex',
        'Gamers are losing their minds over this new RPG fantasy world',
        'Free to play directly in your web browser with stunning graphics.',
        'approved'
      );

      // Creatives for PulseTrade
      insertCreative.run(
        'cr-08',
        'camp-03',
        'PulseTrade 300x250 Crypto Banner',
        'banner_300x250',
        'https://images.unsplash.com/photo-1621416894569-0f39ed31d247?w=600&auto=format&fit=crop&q=80',
        'https://pulsetrade.io/signup?bonus=advortex100',
        'Trade Crypto with 0% Maker Fees',
        'Instant deposit, ultra-low latency execution, $100 welcome bonus.',
        'approved'
      );

      insertCreative.run(
        'cr-09',
        'camp-03',
        'PulseTrade 300x100 Mobile Banner',
        'banner_300x100',
        'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=600&auto=format&fit=crop&q=80',
        'https://pulsetrade.io/mobile?bonus=advortex100',
        'Zero-fee Crypto Trading App',
        'Download PulseTrade mobile app today.',
        'approved'
      );

      // 6. Seed sample impressions & clicks
      const insertImpression = db.prepare(`
        INSERT INTO impressions (id, zone_id, campaign_id, creative_id, publisher_id, advertiser_id, cost, publisher_revenue, platform_fee, country, device, os, browser, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))
      `);

      const insertClick = db.prepare(`
        INSERT INTO clicks (id, impression_id, zone_id, campaign_id, creative_id, publisher_id, advertiser_id, cost, publisher_revenue, ip, user_agent, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))
      `);

      const countries = ['US', 'CA', 'GB', 'DE', 'AU', 'IN', 'FR'];
      const devices = ['desktop', 'mobile', 'tablet'];
      const oss = ['windows', 'macos', 'android', 'ios'];

      for (let i = 1; i <= 60; i++) {
        const impId = `imp-seed-${i}`;
        const offsetMin = `-${Math.floor(Math.random() * 4000)} minutes`;
        const cost = 0.0024;
        const pubRev = cost * 0.70;
        const platFee = cost * 0.30;
        const country = countries[i % countries.length];
        const device = devices[i % devices.length];
        const os = oss[i % oss.length];

        insertImpression.run(
          impId,
          'zone-300x250',
          'camp-01',
          'cr-01',
          'pub-01',
          'adv-02',
          cost,
          pubRev,
          platFee,
          country,
          device,
          os,
          'Chrome',
          offsetMin
        );

        if (i % 5 === 0) {
          insertClick.run(
            `clk-seed-${i}`,
            impId,
            'zone-300x250',
            'camp-01',
            'cr-01',
            'pub-01',
            'adv-02',
            0.35,
            0.245,
            `192.168.1.${10 + i}`,
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
            offsetMin
          );
        }
      }
    }

    global._adVortexDb = db;
  }

  return global._adVortexDb;
}

const db = getDatabase();
export default db;
