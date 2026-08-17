# 🚀 AdVortex - Supabase & PostgreSQL Setup Guide

This guide walks you through connecting your **Supabase PostgreSQL Database** and enabling real multi-tenant authentication for AdVortex.

---

## 1. Create a Free Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and log in.
2. Click **"New Project"**.
3. Choose a project name (e.g. `advortex-traffic-network`) and a secure database password.
4. Select your preferred region (choose the region closest to your Vercel deployment for lowest latency).
5. Wait ~1 minute for Supabase to finish provisioning.

---

## 2. Initialize the Database Schema

1. In your Supabase dashboard, click **"SQL Editor"** on the left navigation bar.
2. Click **"New Query"**.
3. Open the file [`supabase_schema.sql`](./supabase_schema.sql) in this repository.
4. Copy and paste the entire contents into the Supabase SQL Editor.
5. Click **"Run"** (or press `Ctrl + Enter` / `Cmd + Enter`).
6. You will see all tables created:
   - `users`
   - `websites`
   - `zones`
   - `campaigns`
   - `creatives`
   - `impressions`
   - `clicks`
   - `transactions`

---

## 3. Get your Database Connection String

1. In your Supabase dashboard, go to **Project Settings** (gear icon) -> **Database**.
2. Scroll to **"Connection string"** and select the **URI** or **Transaction pooler (Port 6543)** / **Direct connection (Port 5432)** tab.
3. Copy the URI. It looks like:
   ```env
   DATABASE_URL=postgresql://postgres.[PROJECT_REF]:[YOUR_PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?sslmode=require
   ```
   *(Replace `[YOUR_PASSWORD]` with the database password you created in Step 1).*

---

## 4. Add Connection String to Vercel & Local Environment

### In Local Development (`.env.local`):
Create a file named `.env.local` in the project root:
```env
DATABASE_URL=postgresql://postgres.[PROJECT_REF]:[YOUR_PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?sslmode=require
JWT_SECRET=your-secure-jwt-secret-key-32-chars-minimum
```

### In Vercel (Production):
1. Go to your [Vercel Dashboard](https://vercel.com).
2. Select your `traffic-network` project.
3. Go to **Settings** -> **Environment Variables**.
4. Add:
   - **Key**: `DATABASE_URL`
   - **Value**: `postgresql://postgres.[PROJECT_REF]:[YOUR_PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?sslmode=require`
   - **Key**: `JWT_SECRET`
   - **Value**: `advortex-prod-jwt-secret-key-2026`
5. Click **Save** and trigger a **Redeploy**.

---

## 5. Authentication & Default Accounts

AdVortex has built-in bcrypt password hashing and JWT authentication.

### Default Seed Accounts (ready after running `supabase_schema.sql`):
| Role | Email | Default Password | Initial Balance |
| :--- | :--- | :--- | :--- |
| **Advertiser** | `advertiser@apexmedia.com` | `password123` | `$450.00` |
| **Advertiser 2** | `marketing@cyberguard.io` | `password123` | `$320.00` |
| **Publisher** | `owner@viralstreams.net` | `password123` | `$184.60` |
| **Publisher 2** | `contact@gamezonecentral.com` | `password123` | `$95.20` |
| **Super Admin** | `admin@advortex.io` | `password123` | `$0.00` |

### Registering New Real Users:
- Users can click **"Register"** in the top navigation bar.
- Choose **Advertiser (DSP)** or **Publisher (SSP)**.
- New advertisers automatically receive a starter promo balance to test campaign creation.
- New publishers automatically receive a starter website slot and ad zone embed code!
