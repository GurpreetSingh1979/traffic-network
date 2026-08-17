import { Pool, PoolConfig } from 'pg';
import path from 'path';

declare global {
  // eslint-disable-next-line no-var
  var _pgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var _sqliteDb: any | undefined;
}

function getDatabaseUrl(): string | undefined {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.SUPABASE_DB_URL
  );
}

// ----------------------------------------------------------------------------
// PostgreSQL / Supabase Engine
// ----------------------------------------------------------------------------
function getPostgresPool(): Pool | null {
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) return null;

  if (!global._pgPool) {
    const isLocalhost = dbUrl.includes('localhost') || dbUrl.includes('127.0.0.1');
    const config: PoolConfig = {
      connectionString: dbUrl,
      ssl: isLocalhost ? false : { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    };

    global._pgPool = new Pool(config);

    global._pgPool.on('error', (err) => {
      console.error('PostgreSQL connection pool error:', err);
    });
  }

  return global._pgPool;
}

// ----------------------------------------------------------------------------
// SQLite Local Fallback Engine (with Safe Serverless /tmp or In-Memory fallback)
// ----------------------------------------------------------------------------
function getSqliteDb(): any {
  if (!global._sqliteDb) {
    // Dynamic import to prevent bundler errors
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Database = require('better-sqlite3');
    
    // In Vercel serverless / AWS Lambda, process.cwd() is read-only.
    // We use /tmp or fallback to in-memory to prevent "unable to open database file"
    const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NOW_REGION);
    const dbPath = isServerless ? '/tmp/traffic_network.db' : path.join(process.cwd(), 'traffic_network.db');
    
    let db: any;
    try {
      db = new Database(dbPath, { timeout: 7000 });
      try {
        db.pragma('busy_timeout = 5000');
        db.pragma('journal_mode = WAL');
      } catch (e) {
        // Ignore WAL pragma error in concurrent workers
      }
    } catch (err) {
      console.warn('Could not open file-based SQLite, falling back to in-memory database:', err);
      db = new Database(':memory:');
    }

    // Initialize tables if needed
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL DEFAULT '',
        role TEXT NOT NULL CHECK(role IN ('advertiser', 'publisher', 'admin')),
        balance REAL DEFAULT 0,
        company TEXT,
        api_key TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS websites (
        id TEXT PRIMARY KEY,
        publisher_id TEXT NOT NULL,
        domain TEXT NOT NULL,
        category TEXT DEFAULT 'general',
        status TEXT DEFAULT 'active',
        verification_token TEXT,
        verified INTEGER DEFAULT 1,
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
        status TEXT DEFAULT 'completed',
        payment_method TEXT DEFAULT 'card',
        tx_hash TEXT,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Check if default user exists, if not seed initial data
    try {
      const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
      if (userCount && userCount.count === 0) {
        const defaultHash = '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

        const insertUser = db.prepare(`
          INSERT INTO users (id, name, email, password_hash, role, balance, company) VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        insertUser.run('adv-01', 'Apex Media Group (Advertiser)', 'advertiser@apexmedia.com', defaultHash, 'advertiser', 450.00, 'Apex Media LLC');
        insertUser.run('adv-02', 'CyberGuard VPN', 'marketing@cyberguard.io', defaultHash, 'advertiser', 320.00, 'CyberGuard Tech');
        insertUser.run('pub-01', 'ViralStreams & Tech Blog (Publisher)', 'owner@viralstreams.net', defaultHash, 'publisher', 184.60, 'ViralStreams Media');
        insertUser.run('pub-02', 'GameZone Central', 'contact@gamezonecentral.com', defaultHash, 'publisher', 95.20, 'GameZone Interactive');
        insertUser.run('adm-01', 'Global Network Administrator', 'admin@advortex.io', defaultHash, 'admin', 0.00, 'AdVortex Inc.');

        const insertWebsite = db.prepare(`
          INSERT INTO websites (id, publisher_id, domain, category, status) VALUES (?, ?, ?, ?, ?)
        `);
        insertWebsite.run('web-01', 'pub-01', 'viralstreams.net', 'entertainment', 'active');
        insertWebsite.run('web-02', 'pub-01', 'techreviewhub.org', 'tech', 'active');
        insertWebsite.run('web-03', 'pub-02', 'gamezonecentral.com', 'gaming', 'active');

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

        const insertCreative = db.prepare(`
          INSERT INTO creatives (id, campaign_id, title, format, image_url, destination_url, headline, body_text, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        insertCreative.run('cr-01', 'camp-01', 'CyberGuard 300x250 Shield Banner', 'banner_300x250', 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=600&auto=format&fit=crop&q=80', 'https://cyberguard.io/special-deal?ref=advortex', 'Protect Your Privacy Online - 82% Off Today', 'Military-grade encryption, ultra-fast speeds, zero logs.', 'approved');
        insertCreative.run('cr-02', 'camp-01', 'CyberGuard 728x90 Header Banner', 'banner_728x90', 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=900&auto=format&fit=crop&q=80', 'https://cyberguard.io/leaderboard-promo?ref=advortex', 'Secure 10 Devices with 1 Subscription', 'Unlimited bandwidth and global servers in 94 countries.', 'approved');
        insertCreative.run('cr-03', 'camp-01', 'CyberGuard 160x600 Tower Banner', 'banner_160x600', 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=400&auto=format&fit=crop&q=80', 'https://cyberguard.io/skyscraper-promo?ref=advortex', 'Browse Without Limits', 'Bypass Geo-restrictions with Ultra Fast VPN.', 'approved');
        insertCreative.run('cr-04', 'camp-01', 'CyberGuard Popunder Page', 'popunder', '', 'https://cyberguard.io/landing/vpn-deal?ref=advortex_pop', 'Exclusive Flash Deal: Get 3 Months Free', 'Don’t browse unprotected.', 'approved');
        insertCreative.run('cr-05', 'camp-02', 'Mythic Heroes 300x250 Battle Banner', 'banner_300x250', 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=600&auto=format&fit=crop&q=80', 'https://mythicheroesgame.com/play-now?aff=advortex', 'Play Free In Your Browser - No Download Required', 'Build your army, conquer dragons, and dominate the realm.', 'approved');
        insertCreative.run('cr-06', 'camp-02', 'Mythic Heroes 728x90 Leaderboard', 'banner_728x90', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=900&auto=format&fit=crop&q=80', 'https://mythicheroesgame.com/play-now?aff=advortex', 'Join Over 5,000,000 Online Players Today', 'Claim 50 Free Summons in Epic Fantasy RPG.', 'approved');
        insertCreative.run('cr-07', 'camp-02', 'Mythic Heroes Native Widget', 'native', 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=600&auto=format&fit=crop&q=80', 'https://mythicheroesgame.com/native?aff=advortex', 'Gamers are losing their minds over this new RPG fantasy world', 'Free to play directly in your web browser with stunning graphics.', 'approved');
        insertCreative.run('cr-08', 'camp-03', 'PulseTrade 300x250 Crypto Banner', 'banner_300x250', 'https://images.unsplash.com/photo-1621416894569-0f39ed31d247?w=600&auto=format&fit=crop&q=80', 'https://pulsetrade.io/signup?bonus=advortex100', 'Trade Crypto with 0% Maker Fees', 'Instant deposit, ultra-low latency execution, $100 welcome bonus.', 'approved');
        insertCreative.run('cr-09', 'camp-03', 'PulseTrade 300x100 Mobile Banner', 'banner_300x100', 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=600&auto=format&fit=crop&q=80', 'https://pulsetrade.io/mobile?bonus=advortex100', 'Zero-fee Crypto Trading App', 'Download PulseTrade mobile app today.', 'approved');
      }
    } catch (seedErr) {
      console.warn('SQLite seed warning:', seedErr);
    }

    global._sqliteDb = db;
  }

  return global._sqliteDb;
}

// ----------------------------------------------------------------------------
// SQL Query Adapter & Helper Functions
// ----------------------------------------------------------------------------

function convertPlaceholders(sql: string): string {
  let index = 1;
  return sql.replace(/\?/g, () => `$${index++}`);
}

/**
 * Query multiple rows asynchronously (Works with both Supabase/PostgreSQL & SQLite)
 */
export async function query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  const pool = getPostgresPool();
  if (pool) {
    const pgSql = convertPlaceholders(sql);
    const result = await pool.query(pgSql, params);
    return result.rows as T[];
  } else {
    const sqlite = getSqliteDb();
    return sqlite.prepare(sql).all(...params) as T[];
  }
}

/**
 * Query a single row asynchronously (Works with both Supabase/PostgreSQL & SQLite)
 */
export async function queryOne<T = any>(sql: string, params: any[] = []): Promise<T | null> {
  const pool = getPostgresPool();
  if (pool) {
    const pgSql = convertPlaceholders(sql);
    const result = await pool.query(pgSql, params);
    return (result.rows[0] as T) || null;
  } else {
    const sqlite = getSqliteDb();
    const row = sqlite.prepare(sql).get(...params);
    return (row as T) || null;
  }
}

/**
 * Execute an INSERT/UPDATE/DELETE query asynchronously
 */
export async function execute(sql: string, params: any[] = []): Promise<{ rowCount: number }> {
  const pool = getPostgresPool();
  if (pool) {
    const pgSql = convertPlaceholders(sql);
    const result = await pool.query(pgSql, params);
    return { rowCount: result.rowCount || 0 };
  } else {
    const sqlite = getSqliteDb();
    const info = sqlite.prepare(sql).run(...params);
    return { rowCount: info.changes };
  }
}

/**
 * Legacy synchronous prepare helper for backwards compatibility
 */
const db = {
  prepare: (sql: string) => {
    const sqlite = getSqliteDb();
    return sqlite.prepare(sql);
  },
  exec: (sql: string) => {
    const sqlite = getSqliteDb();
    return sqlite.exec(sql);
  },
  isPostgres: () => Boolean(getDatabaseUrl()),
};

export default db;
