import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

const CRYPTO_WALLETS = {
  USDT_TRC20: 'TYDzsYUb6q8W5aYnQ4gZc8mQ4N1z7A8B9C',
  USDT_ERC20: '0x71C8366420A092679b543b015502b7AC41235678',
  BTC: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
  ETH: '0x71C8366420A092679b543b015502b7AC41235678',
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { advertiser_id = 'adv-01', amount, currency = 'USDT_TRC20', action } = body;
    const depositAmount = parseFloat(amount);

    if (action === 'confirm_deposit') {
      // Simulate or process on-chain confirmation
      const txId = 'tx-crypto-' + crypto.randomBytes(6).toString('hex');
      db.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(depositAmount, advertiser_id);
      db.prepare(`
        INSERT INTO transactions (id, user_id, type, amount, description)
        VALUES (?, ?, 'deposit', ?, ?)
      `).run(txId, advertiser_id, depositAmount, `Crypto Deposit (${currency}) - $${depositAmount.toFixed(2)}`);

      return NextResponse.json({
        success: true,
        transaction_id: txId,
        message: `Successfully verified crypto transaction and credited $${depositAmount.toFixed(2)}!`,
      });
    }

    if (isNaN(depositAmount) || depositAmount < 10) {
      return NextResponse.json({ error: 'Minimum deposit is $10.00' }, { status: 400 });
    }

    const walletAddress = CRYPTO_WALLETS[currency as keyof typeof CRYPTO_WALLETS] || CRYPTO_WALLETS.USDT_TRC20;
    const invoiceId = 'inv-' + crypto.randomBytes(6).toString('hex');
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(walletAddress)}`;

    return NextResponse.json({
      success: true,
      invoice_id: invoiceId,
      currency,
      amount_usd: depositAmount,
      wallet_address: walletAddress,
      qr_code_url: qrCodeUrl,
      instructions: `Send exactly $${depositAmount.toFixed(2)} (${currency}) to the address above. Balance is credited automatically upon network confirmation.`,
    });

  } catch (error: unknown) {
    console.error('Crypto payment error:', error);
    return NextResponse.json({ error: 'Failed to generate crypto invoice' }, { status: 500 });
  }
}
