import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { queryOne, execute } from '@/lib/db';
import { hashPassword, signAuthToken, TOKEN_COOKIE_NAME } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password, role, company } = body;

    // 1. Validation
    if (!name || !email || !password || !role) {
      return NextResponse.json(
        { error: 'Name, email, password, and account role are required.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    if (!['advertiser', 'publisher', 'admin'].includes(role)) {
      return NextResponse.json({ error: 'Invalid account role selected.' }, { status: 400 });
    }

    // 2. Check if user already exists
    const existingUser = await queryOne('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email address already exists. Please log in.' },
        { status: 409 }
      );
    }

    // 3. Generate ID & Password Hash
    const prefix = role === 'advertiser' ? 'adv' : role === 'publisher' ? 'pub' : 'adm';
    const userId = `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
    const passwordHash = await hashPassword(password);
    const apiKey = `avx_${crypto.randomBytes(16).toString('hex')}`;
    const initialBalance = role === 'advertiser' ? 100.00 : 0.00; // Starter promo balance for advertisers

    // 4. Save to Database
    await execute(
      `INSERT INTO users (id, name, email, password_hash, role, balance, company, api_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        name.trim(),
        cleanEmail,
        passwordHash,
        role,
        initialBalance,
        company?.trim() || '',
        apiKey,
      ]
    );

    // If publisher, register default starter website & zones for convenience
    if (role === 'publisher') {
      const webId = `web-${crypto.randomBytes(4).toString('hex')}`;
      const defaultDomain = company ? `${company.toLowerCase().replace(/[^a-z0-9]/g, '')}.com` : 'mywebsite.com';
      await execute(
        `INSERT INTO websites (id, publisher_id, domain, category, status) VALUES (?, ?, ?, ?, ?)`,
        [webId, userId, defaultDomain, 'general', 'active']
      );

      // Create default 300x250 zone
      const zoneId = `zone-${crypto.randomBytes(4).toString('hex')}`;
      await execute(
        `INSERT INTO zones (id, publisher_id, website_id, name, format, floor_price, rev_share, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [zoneId, userId, webId, 'Default Sidebar Placement', 'banner_300x250', 0.25, 0.70, 'active']
      );
    }

    // 5. Generate JWT Token
    const userPayload = { id: userId, email: cleanEmail, role };
    const token = signAuthToken(userPayload);

    // 6. Return response with session cookie
    const response = NextResponse.json({
      success: true,
      message: 'Account created successfully!',
      token,
      user: {
        id: userId,
        name: name.trim(),
        email: cleanEmail,
        role,
        balance: initialBalance,
        company: company?.trim() || '',
      },
    });

    response.cookies.set({
      name: TOKEN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: '/',
    });

    return response;
  } catch (error: any) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal registration error' },
      { status: 500 }
    );
  }
}
