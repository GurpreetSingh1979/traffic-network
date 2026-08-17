import { NextRequest, NextResponse } from 'next/server';
import { execute } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import crypto from 'crypto';
import Stripe from 'stripe';

export const dynamic = 'force-dynamic';

const stripeSecret = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecret ? new Stripe(stripeSecret) : null;

export async function POST(req: NextRequest) {
  try {
    const authSession = getAuthUserFromRequest(req);
    const body = await req.json();
    const advertiser_id = authSession?.userId || body.advertiser_id || 'adv-01';
    const amount = body.amount;
    const depositAmount = parseFloat(amount);

    if (isNaN(depositAmount) || depositAmount < 10) {
      return NextResponse.json({ error: 'Minimum deposit is $10.00' }, { status: 400 });
    }

    const host = req.headers.get('host') || 'localhost:4000';
    const protocol = host.includes('localhost') ? 'http' : 'https';
    const origin = `${protocol}://${host}`;

    // 1. If real Stripe API key is present in .env
    if (stripe) {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: 'AdVortex Advertiser Balance Deposit',
                description: `Credit $${depositAmount.toFixed(2)} to advertiser account`,
              },
              unit_amount: Math.round(depositAmount * 100),
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        success_url: `${origin}/?deposit=success&amount=${depositAmount}&tx={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/?deposit=cancelled`,
        metadata: {
          advertiser_id,
          amount: depositAmount.toString(),
        },
      });

      return NextResponse.json({
        mode: 'stripe_live',
        checkout_url: session.url,
        session_id: session.id,
      });
    }

    // 2. Sandbox / Instant Local Mode (When Stripe key is not configured in .env)
    const txId = 'tx-stripe-' + crypto.randomBytes(6).toString('hex');
    await execute('UPDATE users SET balance = balance + ? WHERE id = ?', [depositAmount, advertiser_id]);
    await execute(`
      INSERT INTO transactions (id, user_id, type, amount, description)
      VALUES (?, ?, 'deposit', ?, ?)
    `, [txId, advertiser_id, depositAmount, `Stripe Card Deposit (Sandbox) - $${depositAmount.toFixed(2)}`]);

    return NextResponse.json({
      mode: 'sandbox',
      success: true,
      transaction_id: txId,
      amount: depositAmount,
      message: `Successfully credited $${depositAmount.toFixed(2)} to your wallet!`,
    });

  } catch (error: unknown) {
    console.error('Stripe API error:', error);
    const msg = error instanceof Error ? error.message : 'Payment creation failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
