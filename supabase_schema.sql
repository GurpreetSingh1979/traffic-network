-- ==============================================================================
-- AdVortex Programmatic Ad Network & Exchange - Supabase / PostgreSQL Schema
-- ==============================================================================
-- Run this script in the Supabase SQL Editor (or standard PostgreSQL database)
-- to initialize all tables, indexes, constraints, and seed data.
-- ==============================================================================

-- 1. Enable UUID Extension if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Clean Drop (Optional, for clean resets)
-- DROP TABLE IF EXISTS transactions CASCADE;
-- DROP TABLE IF EXISTS clicks CASCADE;
-- DROP TABLE IF EXISTS impressions CASCADE;
-- DROP TABLE IF EXISTS creatives CASCADE;
-- DROP TABLE IF EXISTS campaigns CASCADE;
-- DROP TABLE IF EXISTS zones CASCADE;
-- DROP TABLE IF EXISTS websites CASCADE;
-- DROP TABLE IF EXISTS users CASCADE;

-- ------------------------------------------------------------------------------
-- 3. Users Table (Advertisers, Publishers, Admin)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('advertiser', 'publisher', 'admin')),
    balance NUMERIC(12, 4) DEFAULT 0.0000,
    company VARCHAR(255),
    api_key VARCHAR(64) UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- ------------------------------------------------------------------------------
-- 4. Publisher Websites
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS websites (
    id VARCHAR(64) PRIMARY KEY,
    publisher_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    domain VARCHAR(255) NOT NULL,
    category VARCHAR(64) DEFAULT 'general',
    status VARCHAR(32) DEFAULT 'active' CHECK (status IN ('active', 'pending', 'rejected', 'paused')),
    verification_token VARCHAR(64),
    verified BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_websites_publisher ON websites(publisher_id);
CREATE INDEX IF NOT EXISTS idx_websites_domain ON websites(domain);

-- ------------------------------------------------------------------------------
-- 5. Ad Zones (Placements)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS zones (
    id VARCHAR(64) PRIMARY KEY,
    publisher_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    website_id VARCHAR(64) NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    format VARCHAR(64) NOT NULL,
    floor_price NUMERIC(10, 4) DEFAULT 0.1000,
    rev_share NUMERIC(5, 4) DEFAULT 0.7000,
    status VARCHAR(32) DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_zones_publisher ON zones(publisher_id);
CREATE INDEX IF NOT EXISTS idx_zones_website ON zones(website_id);
CREATE INDEX IF NOT EXISTS idx_zones_format ON zones(format);

-- ------------------------------------------------------------------------------
-- 6. Advertiser Campaigns
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS campaigns (
    id VARCHAR(64) PRIMARY KEY,
    advertiser_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    pricing_model VARCHAR(16) NOT NULL CHECK (pricing_model IN ('CPM', 'CPC')),
    bid_amount NUMERIC(10, 4) NOT NULL,
    daily_budget NUMERIC(10, 2) DEFAULT 50.00,
    total_budget NUMERIC(10, 2) DEFAULT 500.00,
    spent NUMERIC(12, 4) DEFAULT 0.0000,
    status VARCHAR(32) DEFAULT 'active' CHECK (status IN ('active', 'paused', 'out_of_budget', 'pending_approval', 'rejected')),
    target_countries TEXT DEFAULT '["ALL"]',
    target_devices TEXT DEFAULT '["all"]',
    target_os TEXT DEFAULT '["all"]',
    target_categories TEXT DEFAULT '["all"]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_campaigns_advertiser ON campaigns(advertiser_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);

-- ------------------------------------------------------------------------------
-- 7. Ad Creatives
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS creatives (
    id VARCHAR(64) PRIMARY KEY,
    campaign_id VARCHAR(64) NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    format VARCHAR(64) NOT NULL,
    image_url TEXT,
    destination_url TEXT NOT NULL,
    headline TEXT,
    body_text TEXT,
    status VARCHAR(32) DEFAULT 'approved' CHECK (status IN ('approved', 'pending', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_creatives_campaign ON creatives(campaign_id);
CREATE INDEX IF NOT EXISTS idx_creatives_format ON creatives(format);

-- ------------------------------------------------------------------------------
-- 8. Real-time Ad Impressions
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS impressions (
    id VARCHAR(64) PRIMARY KEY,
    zone_id VARCHAR(64) NOT NULL,
    campaign_id VARCHAR(64) NOT NULL,
    creative_id VARCHAR(64) NOT NULL,
    publisher_id VARCHAR(64) NOT NULL,
    advertiser_id VARCHAR(64) NOT NULL,
    cost NUMERIC(10, 6) NOT NULL,
    publisher_revenue NUMERIC(10, 6) NOT NULL,
    platform_fee NUMERIC(10, 6) NOT NULL,
    ip VARCHAR(64),
    country VARCHAR(8) DEFAULT 'US',
    device VARCHAR(32) DEFAULT 'desktop',
    os VARCHAR(32) DEFAULT 'windows',
    browser VARCHAR(64) DEFAULT 'chrome',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_impressions_zone ON impressions(zone_id);
CREATE INDEX IF NOT EXISTS idx_impressions_campaign ON impressions(campaign_id);
CREATE INDEX IF NOT EXISTS idx_impressions_advertiser ON impressions(advertiser_id);
CREATE INDEX IF NOT EXISTS idx_impressions_publisher ON impressions(publisher_id);
CREATE INDEX IF NOT EXISTS idx_impressions_created_at ON impressions(created_at);

-- ------------------------------------------------------------------------------
-- 9. Real-time Ad Clicks
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clicks (
    id VARCHAR(64) PRIMARY KEY,
    impression_id VARCHAR(64) NOT NULL,
    zone_id VARCHAR(64) NOT NULL,
    campaign_id VARCHAR(64) NOT NULL,
    creative_id VARCHAR(64) NOT NULL,
    publisher_id VARCHAR(64) NOT NULL,
    advertiser_id VARCHAR(64) NOT NULL,
    cost NUMERIC(10, 6) DEFAULT 0.000000,
    publisher_revenue NUMERIC(10, 6) DEFAULT 0.000000,
    ip VARCHAR(64),
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_clicks_zone ON clicks(zone_id);
CREATE INDEX IF NOT EXISTS idx_clicks_campaign ON clicks(campaign_id);
CREATE INDEX IF NOT EXISTS idx_clicks_advertiser ON clicks(advertiser_id);
CREATE INDEX IF NOT EXISTS idx_clicks_publisher ON clicks(publisher_id);

-- ------------------------------------------------------------------------------
-- 10. Financial Transactions (Deposits, Payouts, Earnings, Spends)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transactions (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(32) NOT NULL CHECK (type IN ('deposit', 'spend', 'payout', 'earning')),
    amount NUMERIC(12, 4) NOT NULL,
    status VARCHAR(32) DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
    payment_method VARCHAR(64) DEFAULT 'card',
    tx_hash VARCHAR(255),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at);

-- ------------------------------------------------------------------------------
-- 11. Initial Seed Data (Demo Users & Production Ready Defaults)
-- Note: Passwords are hashed with bcrypt for 'password123'
-- Hash: $2a$10$7s9aXkE1eM6H9B7.n7Kj7eaP1jWvTj4J2V7K5g8n1L2q3P4s5t6u7 (or dynamic)
-- ------------------------------------------------------------------------------
INSERT INTO users (id, name, email, password_hash, role, balance, company) VALUES
('adv-01', 'Apex Media Group', 'advertiser@apexmedia.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'advertiser', 450.00, 'Apex Media LLC'),
('adv-02', 'CyberGuard VPN', 'marketing@cyberguard.io', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'advertiser', 320.00, 'CyberGuard Tech'),
('pub-01', 'ViralStreams & Tech Blog', 'owner@viralstreams.net', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'publisher', 184.60, 'ViralStreams Media'),
('pub-02', 'GameZone Central', 'contact@gamezonecentral.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'publisher', 95.20, 'GameZone Interactive'),
('adm-01', 'Global Network Administrator', 'admin@advortex.io', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 0.00, 'AdVortex Inc.')
ON CONFLICT (id) DO NOTHING;

-- Seed Websites
INSERT INTO websites (id, publisher_id, domain, category, status) VALUES
('web-01', 'pub-01', 'viralstreams.net', 'entertainment', 'active'),
('web-02', 'pub-01', 'techreviewhub.org', 'tech', 'active'),
('web-03', 'pub-02', 'gamezonecentral.com', 'gaming', 'active')
ON CONFLICT (id) DO NOTHING;

-- Seed Zones
INSERT INTO zones (id, publisher_id, website_id, name, format, floor_price, rev_share, status) VALUES
('zone-300x250', 'pub-01', 'web-01', 'Sidebar Medium Rectangle', 'banner_300x250', 0.30, 0.70, 'active'),
('zone-728x90', 'pub-01', 'web-01', 'Top Header Leaderboard', 'banner_728x90', 0.50, 0.70, 'active'),
('zone-160x600', 'pub-01', 'web-01', 'Right Skyscraper Tower', 'banner_160x600', 0.40, 0.70, 'active'),
('zone-300x100', 'pub-01', 'web-01', 'Mobile Anchor Banner', 'banner_300x100', 0.25, 0.70, 'active'),
('zone-popunder', 'pub-01', 'web-01', 'Desktop & Mobile Popunder', 'popunder', 1.00, 0.75, 'active'),
('zone-native', 'pub-01', 'web-02', 'In-Feed Native Recommendation', 'native', 0.35, 0.70, 'active')
ON CONFLICT (id) DO NOTHING;

-- Seed Campaigns
INSERT INTO campaigns (id, advertiser_id, name, pricing_model, bid_amount, daily_budget, total_budget, spent, status, target_countries, target_devices, target_os, target_categories) VALUES
('camp-01', 'adv-02', 'CyberGuard VPN - Global Privacy Deal', 'CPM', 2.40, 100.00, 1000.00, 45.80, 'active', '["US", "CA", "GB", "DE", "AU", "IN"]', '["desktop", "mobile"]', '["all"]', '["tech", "entertainment", "gaming"]'),
('camp-02', 'adv-01', 'Mythic Heroes: RPG MMO Browser Game', 'CPC', 0.35, 75.00, 800.00, 28.50, 'active', '["ALL"]', '["all"]', '["all"]', '["gaming", "entertainment"]'),
('camp-03', 'adv-01', 'PulseTrade: Fast Crypto Exchange', 'CPM', 3.10, 150.00, 1500.00, 89.20, 'active', '["US", "CA", "GB", "DE"]', '["desktop"]', '["windows", "macos"]', '["tech", "general"]')
ON CONFLICT (id) DO NOTHING;

-- Seed Creatives
INSERT INTO creatives (id, campaign_id, title, format, image_url, destination_url, headline, body_text, status) VALUES
('cr-01', 'camp-01', 'CyberGuard 300x250 Shield Banner', 'banner_300x250', 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=600&auto=format&fit=crop&q=80', 'https://cyberguard.io/special-deal?ref=advortex', 'Protect Your Privacy Online - 82% Off Today', 'Military-grade encryption, ultra-fast speeds, zero logs.', 'approved'),
('cr-02', 'camp-01', 'CyberGuard 728x90 Header Banner', 'banner_728x90', 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=900&auto=format&fit=crop&q=80', 'https://cyberguard.io/leaderboard-promo?ref=advortex', 'Secure 10 Devices with 1 Subscription', 'Unlimited bandwidth and global servers in 94 countries.', 'approved'),
('cr-03', 'camp-01', 'CyberGuard 160x600 Tower Banner', 'banner_160x600', 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=400&auto=format&fit=crop&q=80', 'https://cyberguard.io/skyscraper-promo?ref=advortex', 'Browse Without Limits', 'Bypass Geo-restrictions with Ultra Fast VPN.', 'approved'),
('cr-04', 'camp-01', 'CyberGuard Popunder Page', 'popunder', '', 'https://cyberguard.io/landing/vpn-deal?ref=advortex_pop', 'Exclusive Flash Deal: Get 3 Months Free', 'Don’t browse unprotected.', 'approved'),
('cr-05', 'camp-02', 'Mythic Heroes 300x250 Battle Banner', 'banner_300x250', 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=600&auto=format&fit=crop&q=80', 'https://mythicheroesgame.com/play-now?aff=advortex', 'Play Free In Your Browser - No Download Required', 'Build your army, conquer dragons, and dominate the realm.', 'approved'),
('cr-06', 'camp-02', 'Mythic Heroes 728x90 Leaderboard', 'banner_728x90', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=900&auto=format&fit=crop&q=80', 'https://mythicheroesgame.com/play-now?aff=advortex', 'Join Over 5,000,000 Online Players Today', 'Claim 50 Free Summons in Epic Fantasy RPG.', 'approved'),
('cr-07', 'camp-02', 'Mythic Heroes Native Widget', 'native', 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=600&auto=format&fit=crop&q=80', 'https://mythicheroesgame.com/native?aff=advortex', 'Gamers are losing their minds over this new RPG fantasy world', 'Free to play directly in your web browser with stunning graphics.', 'approved'),
('cr-08', 'camp-03', 'PulseTrade 300x250 Crypto Banner', 'banner_300x250', 'https://images.unsplash.com/photo-1621416894569-0f39ed31d247?w=600&auto=format&fit=crop&q=80', 'https://pulsetrade.io/signup?bonus=advortex100', 'Trade Crypto with 0% Maker Fees', 'Instant deposit, ultra-low latency execution, $100 welcome bonus.', 'approved'),
('cr-09', 'camp-03', 'PulseTrade 300x100 Mobile Banner', 'banner_300x100', 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=600&auto=format&fit=crop&q=80', 'https://pulsetrade.io/mobile?bonus=advortex100', 'Zero-fee Crypto Trading App', 'Download PulseTrade mobile app today.', 'approved')
ON CONFLICT (id) DO NOTHING;
