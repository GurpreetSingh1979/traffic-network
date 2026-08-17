'use client';

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Play, 
  Pause, 
  TrendingUp, 
  MousePointer, 
  DollarSign, 
  Eye, 
  Layers, 
  Globe, 
  Smartphone, 
  Monitor, 
  CheckCircle2, 
  X,
  ExternalLink,
  Sparkles,
  RefreshCw
} from 'lucide-react';

interface Campaign {
  id: string;
  name: string;
  pricing_model: 'CPM' | 'CPC';
  bid_amount: number;
  daily_budget: number;
  total_budget: number;
  spent: number;
  status: 'active' | 'paused' | 'out_of_budget' | 'pending_approval' | 'rejected';
  target_countries: string[];
  target_devices: string[];
  target_os: string[];
  target_categories: string[];
  total_impressions: number;
  total_clicks: number;
  ctr: string;
  ecpm: string;
  creatives: Array<{
    id: string;
    title: string;
    format: string;
    image_url: string;
    destination_url: string;
    headline: string;
    body_text: string;
    status: string;
  }>;
}

interface AdvertiserProps {
  onRefreshWallet: () => void;
}

const PRESET_CREATIVES = [
  {
    name: 'CyberGuard VPN Promo',
    format: 'banner_300x250',
    headline: 'Protect Your Online Privacy - 82% Off Today',
    body_text: 'Zero logs, military-grade AES-256 encryption, 94 countries.',
    image_url: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=600&auto=format&fit=crop&q=80',
    destination_url: 'https://cyberguard.io/deal?ref=advortex'
  },
  {
    name: 'Mythic Heroes MMO Game',
    format: 'banner_728x90',
    headline: 'Play Free In Your Browser - 5M+ Players Online',
    body_text: 'No download needed. Claim 50 free hero summons today.',
    image_url: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=900&auto=format&fit=crop&q=80',
    destination_url: 'https://mythicheroesgame.com/play?aff=advortex'
  },
  {
    name: 'PulseTrade Crypto Exchange',
    format: 'banner_160x600',
    headline: '0% Maker Fees on Crypto Trading',
    body_text: 'Instant deposits, lightning fast matching engine, $100 bonus.',
    image_url: 'https://images.unsplash.com/photo-1621416894569-0f39ed31d247?w=600&auto=format&fit=crop&q=80',
    destination_url: 'https://pulsetrade.io/signup?bonus=advortex'
  },
  {
    name: 'TechGear Pro Headphones',
    format: 'native',
    headline: 'These noise-canceling headphones are changing work from home',
    body_text: 'Audiophile acoustic tuning with 40-hour battery life.',
    image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
    destination_url: 'https://techgearpro.com/sale'
  }
];

export default function AdvertiserDashboard({ onRefreshWallet }: AdvertiserProps) {
  const [data, setData] = useState<{
    user: any;
    stats: { total_impressions: number; total_clicks: number; total_spent: number; ctr: string };
    campaigns: Campaign[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [step, setStep] = useState(1);

  // New campaign form state
  const [formData, setFormData] = useState({
    name: '',
    pricing_model: 'CPM' as 'CPM' | 'CPC',
    bid_amount: '2.50',
    daily_budget: '50',
    total_budget: '500',
    target_countries: ['ALL'],
    target_devices: ['all'],
    target_os: ['all'],
    target_categories: ['all'],
    creative: {
      title: '',
      format: 'banner_300x250',
      image_url: '',
      destination_url: 'https://example.com/promo',
      headline: '',
      body_text: '',
    }
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/advertiser?advertiser_id=adv-01');
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error('Failed to load advertiser data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleStatus = async (campaignId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'paused' : 'active';
    try {
      await fetch('/api/advertiser', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaign_id: campaignId, status: nextStatus })
      });
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleApplyPreset = (preset: typeof PRESET_CREATIVES[0]) => {
    setFormData(prev => ({
      ...prev,
      name: preset.name,
      creative: {
        title: preset.name,
        format: preset.format,
        image_url: preset.image_url,
        destination_url: preset.destination_url,
        headline: preset.headline,
        body_text: preset.body_text,
      }
    }));
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/advertiser', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          advertiser_id: 'adv-01',
          name: formData.name || 'New Campaign',
          pricing_model: formData.pricing_model,
          bid_amount: formData.bid_amount,
          daily_budget: formData.daily_budget,
          total_budget: formData.total_budget,
          target_countries: formData.target_countries,
          target_devices: formData.target_devices,
          target_os: formData.target_os,
          target_categories: formData.target_categories,
          creative: formData.creative
        })
      });

      if (res.ok) {
        setIsCreateOpen(false);
        setStep(1);
        fetchData();
        onRefreshWallet();
      }
    } catch (e) {
      console.error('Failed to create campaign', e);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-slate-400">
          <RefreshCw className="h-5 w-5 animate-spin text-blue-500" />
          <span>Loading Advertiser Hub...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>Advertiser Control Hub</span>
            <span className="text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2.5 py-0.5 rounded-full font-semibold">
              DSP Self-Serve
            </span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your programmatic ad campaigns, targeting parameters, creatives, and performance analytics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            className="p-2.5 rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:text-white hover:border-slate-700 transition"
            title="Refresh Data"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-blue-500/25 transition transform active:scale-95"
          >
            <Plus className="h-4 w-4" />
            Create Campaign
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Impressions</span>
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-xl">
              <Eye className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white">
            {data?.stats.total_impressions.toLocaleString()}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>+14.2% from yesterday</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Clicks</span>
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl">
              <MousePointer className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white">
            {data?.stats.total_clicks.toLocaleString()}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-indigo-400 font-medium">
            <span>CTR: {data?.stats.ctr}</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Spend</span>
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white">
            ${data?.stats.total_spent.toFixed(2)}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
            <span>Avg eCPM: $1.85</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Campaigns</span>
            <div className="p-2 bg-purple-500/10 text-purple-400 rounded-xl">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white">
            {data?.campaigns.filter(c => c.status === 'active').length} / {data?.campaigns.length}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-purple-400">
            <span>Real-time Bidding Active</span>
          </div>
        </div>
      </div>

      {/* Campaigns Listing Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Campaigns & Bidding</h2>
          <span className="text-xs text-slate-400">Showing {data?.campaigns.length} campaigns</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5">Campaign & Creative</th>
                <th className="py-3.5 px-5">Model & Bid</th>
                <th className="py-3.5 px-5">Targeting</th>
                <th className="py-3.5 px-5">Impressions</th>
                <th className="py-3.5 px-5">Clicks / CTR</th>
                <th className="py-3.5 px-5">Spent / Budget</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {data?.campaigns.map((camp) => {
                const creative = camp.creatives[0];
                const isRunning = camp.status === 'active';
                const percentSpent = Math.min(100, (camp.spent / camp.total_budget) * 100);

                return (
                  <tr key={camp.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-4 px-5">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        isRunning 
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${isRunning ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                        {camp.status}
                      </span>
                    </td>

                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        {creative?.image_url ? (
                          <img 
                            src={creative.image_url} 
                            alt="" 
                            className="h-10 w-10 object-cover rounded-lg border border-slate-700 bg-slate-800 flex-shrink-0"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 text-xs font-bold">
                            POP
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-white">{camp.name}</div>
                          <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[11px]">
                              {creative?.format || 'banner_300x250'}
                            </span>
                            <a 
                              href={creative?.destination_url} 
                              target="_blank" 
                              rel="noreferrer"
                              className="text-blue-400 hover:underline flex items-center gap-1 truncate max-w-[150px]"
                            >
                              URL <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-5">
                      <div className="font-semibold text-white">
                        ${camp.bid_amount.toFixed(2)}
                        <span className="text-xs text-slate-400 ml-1 font-normal">/{camp.pricing_model}</span>
                      </div>
                      <div className="text-xs text-slate-400">eCPM: {camp.ecpm}</div>
                    </td>

                    <td className="py-4 px-5">
                      <div className="flex flex-wrap gap-1 max-w-[160px]">
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {camp.target_countries.includes('ALL') ? '🌍 All Geos' : `🌍 ${camp.target_countries.join(', ')}`}
                        </span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {camp.target_devices.includes('all') ? '📱 All Devices' : `📱 ${camp.target_devices.join(', ')}`}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-5 font-semibold text-white">
                      {camp.total_impressions.toLocaleString()}
                    </td>

                    <td className="py-4 px-5">
                      <div className="font-semibold text-white">{camp.total_clicks}</div>
                      <div className="text-xs text-emerald-400">{camp.ctr} CTR</div>
                    </td>

                    <td className="py-4 px-5">
                      <div className="font-medium text-white">
                        ${camp.spent.toFixed(2)} <span className="text-xs text-slate-400">/ ${camp.total_budget}</span>
                      </div>
                      <div className="w-24 bg-slate-800 h-1.5 rounded-full mt-1.5 overflow-hidden">
                        <div 
                          className="bg-blue-500 h-full rounded-full transition-all"
                          style={{ width: `${percentSpent}%` }}
                        />
                      </div>
                    </td>

                    <td className="py-4 px-5 text-right">
                      <button
                        onClick={() => handleToggleStatus(camp.id, camp.status)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 ml-auto ${
                          isRunning
                            ? 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/30'
                            : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/30'
                        }`}
                      >
                        {isRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                        {isRunning ? 'Pause' : 'Resume'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Campaign Creation Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-scaleUp my-8">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-white">Create New Ad Campaign</h3>
                  <p className="text-xs text-slate-400">Step {step} of 3</p>
                </div>
              </div>
              <button 
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign}>
              <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                {/* Step 1: Campaign details & Presets */}
                {step === 1 && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-bold uppercase text-slate-300">Quick Test Presets (Optional)</label>
                        <span className="text-[11px] text-blue-400">Click to autofill</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {PRESET_CREATIVES.map((preset, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleApplyPreset(preset)}
                            className="p-2.5 rounded-xl border border-slate-800 bg-slate-950/60 hover:border-blue-500/50 text-left transition flex items-center gap-2"
                          >
                            <img src={preset.image_url} alt="" className="h-8 w-8 rounded object-cover flex-shrink-0" />
                            <div className="truncate">
                              <div className="text-xs font-bold text-white truncate">{preset.name}</div>
                              <div className="text-[10px] text-slate-400">{preset.format}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Campaign Name</label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Summer VPN Deal - US/EU"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Pricing Model</label>
                        <select
                          value={formData.pricing_model}
                          onChange={e => setFormData({ ...formData, pricing_model: e.target.value as 'CPM' | 'CPC' })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                        >
                          <option value="CPM">CPM (Cost per 1,000 Views)</option>
                          <option value="CPC">CPC (Cost per Click)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                          {formData.pricing_model === 'CPM' ? 'CPM Bid ($)' : 'CPC Bid ($)'}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={formData.bid_amount}
                          onChange={e => setFormData({ ...formData, bid_amount: e.target.value })}
                          placeholder="2.50"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Daily Budget ($)</label>
                        <input
                          type="number"
                          step="1"
                          value={formData.daily_budget}
                          onChange={e => setFormData({ ...formData, daily_budget: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Total Budget ($)</label>
                        <input
                          type="number"
                          step="1"
                          value={formData.total_budget}
                          onChange={e => setFormData({ ...formData, total_budget: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2: Targeting */}
                {step === 2 && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">Geo Countries</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['ALL', 'US', 'CA', 'GB', 'DE', 'AU', 'IN', 'FR', 'JP'].map(geo => (
                          <button
                            key={geo}
                            type="button"
                            onClick={() => {
                              const curr = formData.target_countries;
                              if (geo === 'ALL') {
                                setFormData({ ...formData, target_countries: ['ALL'] });
                              } else {
                                const next = curr.includes(geo)
                                  ? curr.filter(c => c !== geo)
                                  : [...curr.filter(c => c !== 'ALL'), geo];
                                setFormData({ ...formData, target_countries: next.length ? next : ['ALL'] });
                              }
                            }}
                            className={`p-2 rounded-lg text-xs font-medium border text-center transition ${
                              formData.target_countries.includes(geo)
                                ? 'bg-blue-600/20 text-blue-400 border-blue-500'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                            }`}
                          >
                            {geo === 'ALL' ? '🌍 All Countries' : `🏳️ ${geo}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">Device Targeting</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['all', 'desktop', 'mobile'].map(dev => (
                          <button
                            key={dev}
                            type="button"
                            onClick={() => setFormData({ ...formData, target_devices: [dev] })}
                            className={`p-2.5 rounded-lg text-xs font-medium border text-center capitalize transition ${
                              formData.target_devices.includes(dev)
                                ? 'bg-blue-600/20 text-blue-400 border-blue-500'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                            }`}
                          >
                            {dev === 'all' ? 'All Devices' : dev}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">Categories</label>
                      <div className="grid grid-cols-2 gap-2">
                        {['all', 'tech', 'gaming', 'entertainment'].map(cat => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setFormData({ ...formData, target_categories: [cat] })}
                            className={`p-2 rounded-lg text-xs font-medium border text-center capitalize transition ${
                              formData.target_categories.includes(cat)
                                ? 'bg-blue-600/20 text-blue-400 border-blue-500'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                            }`}
                          >
                            {cat === 'all' ? 'All Categories' : cat}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 3: Creative */}
                {step === 3 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Ad Format</label>
                        <select
                          value={formData.creative.format}
                          onChange={e => setFormData({
                            ...formData,
                            creative: { ...formData.creative, format: e.target.value }
                          })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                        >
                          <option value="banner_300x250">Medium Rectangle (300x250)</option>
                          <option value="banner_728x90">Leaderboard (728x90)</option>
                          <option value="banner_160x600">Wide Skyscraper (160x600)</option>
                          <option value="banner_300x100">Mobile Banner (300x100)</option>
                          <option value="popunder">Desktop/Mobile Popunder</option>
                          <option value="native">Native Recommendation Card</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Target Landing URL</label>
                        <input
                          type="url"
                          required
                          value={formData.creative.destination_url}
                          onChange={e => setFormData({
                            ...formData,
                            creative: { ...formData.creative, destination_url: e.target.value }
                          })}
                          placeholder="https://yourbrand.com/offer"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Banner Image URL</label>
                      <input
                        type="url"
                        value={formData.creative.image_url}
                        onChange={e => setFormData({
                          ...formData,
                          creative: { ...formData.creative, image_url: e.target.value }
                        })}
                        placeholder="https://images.unsplash.com/photo-..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Ad Headline</label>
                      <input
                        type="text"
                        value={formData.creative.headline}
                        onChange={e => setFormData({
                          ...formData,
                          creative: { ...formData.creative, headline: e.target.value }
                        })}
                        placeholder="Special Promo: Get 80% Off Today"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Description / Copy</label>
                      <textarea
                        rows={2}
                        value={formData.creative.body_text}
                        onChange={e => setFormData({
                          ...formData,
                          creative: { ...formData.creative, body_text: e.target.value }
                        })}
                        placeholder="Short compelling sentence to drive clicks..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    {/* Live Preview Box */}
                    {formData.creative.image_url && (
                      <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                        <span className="text-[10px] text-slate-400 font-bold uppercase block mb-2">Live Creative Preview</span>
                        <div className="relative rounded-lg overflow-hidden border border-slate-700 max-w-sm">
                          <img src={formData.creative.image_url} alt="" className="w-full h-32 object-cover" />
                          <div className="p-2 bg-slate-900">
                            <div className="text-xs font-bold text-white truncate">{formData.creative.headline || 'Headline'}</div>
                            <div className="text-[11px] text-slate-400 truncate">{formData.creative.body_text || 'Description'}</div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Modal footer */}
              <div className="p-5 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep(step - 1)}
                    className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-400 hover:text-white"
                  >
                    Back
                  </button>
                ) : <div />}

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={() => setStep(step + 1)}
                    className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2 rounded-xl text-sm font-semibold transition"
                  >
                    Next: {step === 1 ? 'Targeting' : 'Creatives'}
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-6 py-2 rounded-xl text-sm font-bold shadow-lg shadow-emerald-500/25 transition"
                  >
                    Launch Campaign
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
