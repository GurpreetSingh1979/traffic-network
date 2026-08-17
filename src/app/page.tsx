'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import AuthModal from '@/components/AuthModal';
import AdvertiserDashboard from '@/components/AdvertiserDashboard';
import PublisherDashboard from '@/components/PublisherDashboard';
import AdminDashboard from '@/components/AdminDashboard';
import LivePlayground from '@/components/LivePlayground';
import { 
  DollarSign, 
  X, 
  CheckCircle, 
  CreditCard, 
  Zap, 
  HelpCircle, 
  ArrowRight, 
  Globe2, 
  ShoppingBag,
  Store,
  Sliders,
  QrCode,
  Copy,
  Check,
  ShieldCheck,
  UserCheck
} from 'lucide-react';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'advertiser' | 'publisher' | 'admin' | 'playground'>('playground');
  const [walletBalance, setWalletBalance] = useState(450.00);
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [isTopupOpen, setIsTopupOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState('100');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'crypto' | 'sandbox'>('card');
  const [cryptoCurrency, setCryptoCurrency] = useState('USDT_TRC20');
  const [cryptoInvoice, setCryptoInvoice] = useState<{
    wallet_address: string;
    qr_code_url: string;
    amount_usd: number;
    currency: string;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [depositSuccess, setDepositSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showGuide, setShowGuide] = useState(true);

  // Fetch authenticated session
  const checkAuthSession = async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (data.authenticated && data.user) {
        setCurrentUser(data.user);
        setWalletBalance(data.user.balance || 0);
      }
    } catch (e) {
      console.error('Session check failed', e);
    }
  };

  const refreshWallet = async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (data?.user?.balance !== undefined) {
        setWalletBalance(data.user.balance);
        setCurrentUser(data.user);
      } else {
        // Fallback
        const advRes = await fetch('/api/advertiser');
        const advData = await advRes.json();
        if (advData?.user?.balance !== undefined) {
          setWalletBalance(advData.user.balance);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    checkAuthSession();
  }, []);

  const handleAuthSuccess = (user: any) => {
    setCurrentUser(user);
    setWalletBalance(user.balance || 0);
    if (user.role === 'advertiser') {
      setActiveTab('advertiser');
    } else if (user.role === 'publisher') {
      setActiveTab('publisher');
    } else if (user.role === 'admin') {
      setActiveTab('admin');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setCurrentUser(null);
      setWalletBalance(0);
      setActiveTab('playground');
    } catch (e) {
      console.error('Logout error', e);
    }
  };

  const handleSwitchDemo = async (role: 'advertiser' | 'publisher' | 'admin') => {
    try {
      const res = await fetch('/api/auth/switch-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setCurrentUser(data.user);
        setWalletBalance(data.user.balance || 0);
        setActiveTab(role);
      }
    } catch (e) {
      console.error('Demo switch error', e);
    }
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    try {
      if (paymentMethod === 'card') {
        const res = await fetch('/api/payments/stripe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            advertiser_id: currentUser?.id || 'adv-01',
            amount: depositAmount,
          })
        });
        const data = await res.json();
        if (data.checkout_url) {
          window.location.href = data.checkout_url;
          return;
        }
        if (data.success) {
          setDepositSuccess(true);
          refreshWallet();
          setTimeout(() => {
            setDepositSuccess(false);
            setIsTopupOpen(false);
          }, 1200);
        }
      } else if (paymentMethod === 'crypto') {
        const res = await fetch('/api/payments/crypto', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            advertiser_id: currentUser?.id || 'adv-01',
            amount: depositAmount,
            currency: cryptoCurrency,
          })
        });
        const data = await res.json();
        if (data.success) {
          setCryptoInvoice(data);
        }
      } else {
        // Instant Sandbox
        const res = await fetch('/api/advertiser', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'topup',
            advertiser_id: currentUser?.id || 'adv-01',
            amount: depositAmount,
          })
        });
        if (res.ok) {
          setDepositSuccess(true);
          refreshWallet();
          setTimeout(() => {
            setDepositSuccess(false);
            setIsTopupOpen(false);
          }, 1200);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmCrypto = async () => {
    setIsProcessing(true);
    try {
      const res = await fetch('/api/payments/crypto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'confirm_deposit',
          advertiser_id: currentUser?.id || 'adv-01',
          amount: depositAmount,
          currency: cryptoCurrency,
        })
      });
      const data = await res.json();
      if (data.success) {
        setCryptoInvoice(null);
        setDepositSuccess(true);
        refreshWallet();
        setTimeout(() => {
          setDepositSuccess(false);
          setIsTopupOpen(false);
        }, 1200);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-orange-500 selection:text-white">
      {/* Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        walletBalance={walletBalance}
        onOpenTopup={() => {
          setCryptoInvoice(null);
          setIsTopupOpen(true);
        }}
        currentUser={currentUser}
        onOpenAuthModal={(mode) => {
          setAuthModalMode(mode);
          setIsAuthModalOpen(true);
        }}
        onLogout={handleLogout}
        onSwitchDemo={handleSwitchDemo}
      />

      {/* Visual Role Explainer Banner */}
      {showGuide && (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start md:items-center gap-3">
              <div className="p-2 bg-orange-500/20 text-orange-400 rounded-xl flex-shrink-0 mt-0.5 md:mt-0">
                <HelpCircle className="h-5 w-5" />
              </div>
              <div className="text-xs">
                <span className="font-bold text-white text-sm block">Quick Role Guide: Who uses which tab?</span>
                <span className="text-slate-300">
                  This system contains 3 distinct user portals + 1 live simulation website:
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button 
                onClick={() => setActiveTab('advertiser')}
                className={`px-2.5 py-1 rounded-lg border font-medium transition flex items-center gap-1.5 ${
                  activeTab === 'advertiser' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                <ShoppingBag className="h-3.5 w-3.5 text-blue-400" />
                <strong>1. Advertiser</strong> (Buys Ads)
              </button>

              <button 
                onClick={() => setActiveTab('publisher')}
                className={`px-2.5 py-1 rounded-lg border font-medium transition flex items-center gap-1.5 ${
                  activeTab === 'publisher' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                <Store className="h-3.5 w-3.5 text-emerald-400" />
                <strong>2. Publisher</strong> (Sells Ad Space)
              </button>

              <button 
                onClick={() => setActiveTab('playground')}
                className={`px-2.5 py-1 rounded-lg border font-medium transition flex items-center gap-1.5 ${
                  activeTab === 'playground' ? 'bg-orange-600 border-orange-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                <Globe2 className="h-3.5 w-3.5 text-orange-400" />
                <strong>3. Live Website</strong> (See Ads Live)
              </button>

              <button 
                onClick={() => setActiveTab('admin')}
                className={`px-2.5 py-1 rounded-lg border font-medium transition flex items-center gap-1.5 ${
                  activeTab === 'admin' ? 'bg-purple-600 border-purple-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                <Sliders className="h-3.5 w-3.5 text-purple-400" />
                <strong>4. Admin</strong> (Network Owner)
              </button>

              <button 
                onClick={() => setShowGuide(false)}
                className="text-slate-500 hover:text-slate-300 p-1 ml-2"
                title="Dismiss guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'advertiser' && (
          <div className="space-y-6">
            <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-2xl text-xs text-blue-200 flex items-start gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400 flex-shrink-0 font-bold">DSP</div>
              <div>
                <strong className="text-white text-sm block">You are in the Advertiser Portal (The Buyer Side):</strong>
                This is what your clients who want to promote products (like CyberGuard VPN or Mythic Heroes) see. They deposit funds into their wallet, create ad campaigns, choose targeting (e.g. US desktop visitors), and track clicks.
              </div>
            </div>
            <AdvertiserDashboard onRefreshWallet={refreshWallet} />
          </div>
        )}

        {activeTab === 'publisher' && (
          <div className="space-y-6">
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-xs text-emerald-200 flex items-start gap-3">
              <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-400 flex-shrink-0 font-bold">SSP</div>
              <div>
                <strong className="text-white text-sm block">You are in the Publisher Portal (The Seller Side):</strong>
                This is what website owners see. They register their website (e.g. `viralstreams.net`), create an ad zone (like 300x250 Medium Rectangle), copy the Javascript embed tag to paste on their website, and collect 70% revenue share.
              </div>
            </div>
            <PublisherDashboard onRefreshWallet={refreshWallet} />
          </div>
        )}

        {activeTab === 'admin' && (
          <div className="space-y-6">
            <div className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-2xl text-xs text-purple-200 flex items-start gap-3">
              <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400 flex-shrink-0 font-bold">OWNER</div>
              <div>
                <strong className="text-white text-sm block">You are in the Platform Admin Console (Your Control Room):</strong>
                This is what YOU see as the owner of the ad network. You monitor total network revenue, your 30% platform profit cut, approve/reject advertiser creatives, and watch the real-time sub-50ms auction stream.
              </div>
            </div>
            <AdminDashboard onRefreshWallet={refreshWallet} />
          </div>
        )}

        {activeTab === 'playground' && (
          <div className="space-y-6">
            <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-2xl text-xs text-orange-200 flex items-start gap-3">
              <div className="p-2 bg-orange-500/20 rounded-lg text-orange-400 flex-shrink-0 font-bold">TEST</div>
              <div>
                <strong className="text-white text-sm block">You are in the Live Demo Site (The Visitor Experience):</strong>
                This simulates a real visitor browsing a publisher website (`viralstreams.net`). The ads you see inside the page are being fetched live from the ad server! Click any ad banner to test click redirects and watch balances change immediately.
              </div>
            </div>
            <LivePlayground onRefreshWallet={refreshWallet} />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-8 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-300">AdVortex Traffic Network</span>
            <span>•</span>
            <span>Sub-50ms Programmatic Auction Engine</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Stripe & USDT Gateway Ready</span>
            <span>Anti-Fraud Engine</span>
            <span>Universal Tag Protocol</span>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
        initialMode={authModalMode}
      />

      {/* Enhanced Multi-Gateway Deposit Modal */}
      {isTopupOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-scaleUp">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
                  <CreditCard className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-white">Deposit Advertiser Balance</h3>
                  <p className="text-xs text-slate-400">Instant Wallet Top-Up</p>
                </div>
              </div>
              <button 
                onClick={() => setIsTopupOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {depositSuccess ? (
                <div className="p-8 text-center space-y-3">
                  <CheckCircle className="h-14 w-14 text-emerald-400 mx-auto animate-bounce" />
                  <h4 className="font-bold text-white text-lg">Deposit Completed Successfully!</h4>
                  <p className="text-xs text-slate-300">
                    Your advertiser wallet has been credited with <strong>${depositAmount}</strong>.
                  </p>
                </div>
              ) : cryptoInvoice ? (
                /* Crypto Payment Screen */
                <div className="space-y-4 animate-fadeIn">
                  <div className="text-center space-y-1">
                    <span className="text-xs font-bold uppercase text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                      Crypto Deposit Invoice
                    </span>
                    <h4 className="text-xl font-bold text-white">Send exactly ${depositAmount} USD</h4>
                    <p className="text-xs text-slate-400">{cryptoInvoice.currency} Network</p>
                  </div>

                  <div className="flex flex-col items-center justify-center p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                    <img 
                      src={cryptoInvoice.qr_code_url} 
                      alt="Deposit QR Code" 
                      className="w-40 h-40 bg-white p-2 rounded-xl"
                    />
                    <div className="w-full">
                      <label className="text-[10px] text-slate-500 uppercase font-bold block mb-1">
                        Deposit Address ({cryptoInvoice.currency}):
                      </label>
                      <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-2 rounded-lg">
                        <span className="text-xs font-mono text-slate-300 truncate flex-1">
                          {cryptoInvoice.wallet_address}
                        </span>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(cryptoInvoice.wallet_address);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          }}
                          className="p-1 text-slate-400 hover:text-white"
                          title="Copy Address"
                        >
                          {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-200">
                    Send only {cryptoInvoice.currency} to this address. Credits are deposited after 1 block confirmation.
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCryptoInvoice(null)}
                      className="flex-1 py-2.5 rounded-xl border border-slate-800 text-xs font-bold text-slate-400 hover:text-white"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmCrypto}
                      disabled={isProcessing}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2.5 rounded-xl transition"
                    >
                      {isProcessing ? 'Verifying...' : 'I Have Paid'}
                    </button>
                  </div>
                </div>
              ) : (
                /* Payment Gateway Selection Form */
                <form onSubmit={handleDepositSubmit} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-2">Select Amount</label>
                    <div className="grid grid-cols-4 gap-2 mb-3">
                      {['50', '100', '250', '500'].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setDepositAmount(amt)}
                          className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                            depositAmount === amt 
                              ? 'border-orange-500 bg-orange-500/10 text-orange-400 ring-2 ring-orange-500/20' 
                              : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                          }`}
                        >
                          ${amt}
                        </button>
                      ))}
                    </div>
                    <div className="relative">
                      <DollarSign className="h-4 w-4 text-slate-500 absolute left-3 top-3" />
                      <input
                        type="number"
                        min="10"
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-9 pr-4 text-sm text-white focus:outline-none focus:border-orange-500"
                        placeholder="Custom amount"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-2">Payment Method</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('card')}
                        className={`p-3 rounded-xl border text-center transition-all ${
                          paymentMethod === 'card'
                            ? 'border-blue-500 bg-blue-500/10 text-white ring-2 ring-blue-500/30'
                            : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <CreditCard className="h-4 w-4 mx-auto mb-1 text-blue-400" />
                        <div className="text-xs font-bold">Credit Card</div>
                        <div className="text-[10px] text-slate-500">Stripe Checkout</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('crypto')}
                        className={`p-3 rounded-xl border text-center transition-all ${
                          paymentMethod === 'crypto'
                            ? 'border-emerald-500 bg-emerald-500/10 text-white ring-2 ring-emerald-500/30'
                            : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <QrCode className="h-4 w-4 mx-auto mb-1 text-emerald-400" />
                        <div className="text-xs font-bold">USDT / Crypto</div>
                        <div className="text-[10px] text-slate-500">TRC-20 & BTC</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('sandbox')}
                        className={`p-3 rounded-xl border text-center transition-all ${
                          paymentMethod === 'sandbox'
                            ? 'border-amber-500 bg-amber-500/10 text-white ring-2 ring-amber-500/30'
                            : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <Zap className="h-4 w-4 mx-auto mb-1 text-amber-400" />
                        <div className="text-xs font-bold">Instant Sandbox</div>
                        <div className="text-[10px] text-slate-500">Free Test Top-Up</div>
                      </button>
                    </div>
                  </div>

                  {paymentMethod === 'crypto' && (
                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <label className="text-[11px] text-slate-400 font-semibold block">Select Currency:</label>
                      <select 
                        value={cryptoCurrency} 
                        onChange={(e) => setCryptoCurrency(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none"
                      >
                        <option value="USDT_TRC20">USDT (TRC-20) - Instant Low Fee</option>
                        <option value="USDT_ERC20">USDT (ERC-20)</option>
                        <option value="BTC">Bitcoin (BTC)</option>
                        <option value="ETH">Ethereum (ETH)</option>
                      </select>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-emerald-600/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isProcessing ? 'Processing...' : `Proceed with $${depositAmount} Deposit`}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
