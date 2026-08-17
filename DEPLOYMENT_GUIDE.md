# 🚀 Production Deployment & Launch Guide

This guide explains how to deploy your **AdVortex Ad Network** to the internet with a custom domain and live payment processing.

---

## 🌟 Option 1: 1-Click Cloud Deployment (Railway / Render / Vercel) — *Recommended & Easiest*

### Deploying to Railway.app:
1. Push this folder to a private GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial AdVortex Ad Network"
   git remote add origin https://github.com/your-username/my-ad-network.git
   git push -u origin main
   ```
2. Go to [Railway.app](https://railway.app) and click **New Project** → **Deploy from GitHub repo**.
3. Railway will automatically detect the Next.js app and build it.
4. Under **Settings → Custom Domain**, enter your custom domain (e.g. `adnetwork.com`).
5. Update your domain's DNS CNAME record to point to Railway.

---

## 🖥️ Option 2: Deploying to a VPS (Hetzner, DigitalOcean, AWS Lightsail)

If you have a Linux VPS (Ubuntu 22.04 / 24.04):

1. **Install Node.js & Docker / PM2**:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt-get install -y nodejs
   sudo npm install -g pm2
   ```

2. **Clone & Build**:
   ```bash
   git clone https://github.com/your-username/my-ad-network.git /var/www/ad-network
   cd /var/www/ad-network
   npm ci
   npm run build
   pm2 start npm --name "ad-network" -- start
   pm2 save
   ```

3. **Configure Nginx Reverse Proxy & Free SSL (Certbot)**:
   ```nginx
   server {
       server_name yourdomain.com www.yourdomain.com;

       location / {
           proxy_pass http://127.0.0.1:4000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```
   Install SSL with one command:
   ```bash
   sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
   ```

---

## 💳 Enabling Real Payment Gateways

Edit `.env` on your production server:

### 1. Credit Card Deposits (Stripe):
- Get your keys from [Stripe Dashboard](https://dashboard.stripe.com/apikeys).
- Add to `.env`:
  ```env
  STRIPE_SECRET_KEY=sk_live_...
  STRIPE_PUBLISHABLE_KEY=pk_live_...
  ```

### 2. Crypto Deposits (USDT TRC-20, BTC, ETH):
- Add your payout wallet addresses to `.env`:
  ```env
  CRYPTO_USDT_TRC20_WALLET=TYDzsYUb6q8W5aYnQ4gZc8mQ4N1z7A8B9C
  CRYPTO_BTC_WALLET=bc1qxy...
  ```

---

## 🌐 How Publishers Embed Your Real Ad Tag

Once your domain is live (e.g. `https://yourdomain.com`), any website owner in the world can monetize their site by pasting:

```html
<div id="advortex-zone-300x250"></div>
<script async src="https://yourdomain.com/tag.js" data-zone-id="zone-300x250" data-container="advortex-zone-300x250"></script>
```

Your server will handle the sub-50ms auction, serve the winning banner, track clicks, and credit their wallet automatically!
