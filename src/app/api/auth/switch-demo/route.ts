import { NextRequest, NextResponse } from 'next/server';
import { queryOne } from '@/lib/db';
import { signAuthToken, TOKEN_COOKIE_NAME } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const role = body.role || 'advertiser'; // 'advertiser', 'publisher', 'admin'

    let targetUserId = 'adv-01';
    if (role === 'publisher') targetUserId = 'pub-01';
    if (role === 'admin') targetUserId = 'adm-01';

    // Find the demo user
    let user = await queryOne('SELECT * FROM users WHERE id = ?', [targetUserId]);

    // If specific demo user not found, find any user with that role
    if (!user) {
      user = await queryOne('SELECT * FROM users WHERE role = ? LIMIT 1', [role]);
    }

    if (!user) {
      return NextResponse.json({ error: 'Demo user not found for role' }, { status: 404 });
    }

    const token = signAuthToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    const response = NextResponse.json({
      success: true,
      message: `Switched to demo ${user.role} account`,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        balance: Number(user.balance || 0),
        company: user.company || '',
      },
    });

    response.cookies.set({
      name: TOKEN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (error: any) {
    console.error('Demo switch error:', error);
    return NextResponse.json(
      { error: error.message || 'Error switching demo user' },
      { status: 500 }
    );
  }
}
