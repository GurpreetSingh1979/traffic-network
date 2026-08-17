import { NextRequest, NextResponse } from 'next/server';
import { queryOne } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authSession = getAuthUserFromRequest(req);

    if (!authSession) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
    }

    const user = await queryOne(
      'SELECT id, name, email, role, balance, company, api_key, created_at FROM users WHERE id = ?',
      [authSession.userId]
    );

    if (!user) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        balance: Number(user.balance || 0),
        company: user.company || '',
        apiKey: user.api_key || '',
        createdAt: user.created_at,
      },
    });
  } catch (error: any) {
    console.error('Session retrieval error:', error);
    return NextResponse.json(
      { error: error.message || 'Error checking session' },
      { status: 500 }
    );
  }
}
