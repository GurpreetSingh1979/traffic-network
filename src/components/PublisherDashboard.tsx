'use client';

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Layers, 
  Globe, 
  DollarSign, 
  TrendingUp, 
  Eye, 
  MousePointer, 
  Copy, 
  Check, 
  Code, 
  X,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  Zap
} from 'lucide-react';

interface Zone {
  id: string;
  website_id: string;
  website_domain: string;
  name: string;
  format: string;
  floor_price: number;
  rev_share: number;
  status: string;
  total_impressions: number;
  total_clicks: number;
  total_revenue: string;
  ecpm: string;
  ctr: string;
}

interface Website {
  id: string;
  domain: string;
  category: string;
  status: string;
}

interface PublisherProps {
  onRefreshWallet: () => void;
}

export default function PublisherDashboard({ onRefreshWallet }: PublisherProps) {
  const [data, setData] = useState<{
    user: any;
    stats: { total_impressions: number; total_clicks: number; total_earnings: number; average_ecpm: string };
    websites: Website[];
    zones: Zone[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isAddSiteOpen, setIsAddSiteOpen] = useState(false);
  const [isAddZoneOpen, setIsAddZoneOpen] = useState(false);
  const [isTagModalOpen, setIsTagModalOpen] = useState(false);
  const [isPayoutOpen, setIsPayoutOpen] = useState(false);
  const [selectedZone, setSelectedZone] = useState<Zone | null>(null);
  const [copied, setCopied] = useState(false);

  // Forms
  const [newSiteDomain, setNewSiteDomain] = useState('');
  const [newSiteCategory, setNewSiteCategory] = useState('tech');

  const [newZoneData, setNewZoneData] = useState({
    website_id: '',
    name: '',
    format: 'banner_300x250',
    floor_price: '0.30',
  });

  const [payoutAmount, setPayoutAmount] = useState('50');

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/publisher?publisher_id=pub-01');
      const json = await res.json();
      setData(json);
      if (json.websites && json.websites.length > 0 && !newZoneData.website_id) {
        setNewZoneData(prev => ({ ...prev, website_id: json.websites[0].id }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/publisher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_website',
          publisher_id: 'pub-01',
          domain: newSiteDomain,
          category: newSiteCategory,
        })
      });
      setIsAddSiteOpen(false);
      setNewSiteDomain('');
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddZone = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/publisher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_zone',
          publisher_id: 'pub-01',
          website_id: newZoneData.website_id,
          name: newZoneData.name || `${newZoneData.format} Placement`,
          format: newZoneData.format,
          floor_price: newZoneData.floor_price,
        })
      });
      if (res.ok) {
        setIsAddZoneOpen(false);
        setNewZoneData({
          website_id: data?.websites[0]?.id || '',
          name: '',
          format: 'banner_300x250',
          floor_price: '0.30'
        });
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/publisher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'request_payout',
          publisher_id: 'pub-01',
          amount: payoutAmount,
        })
      });
      setIsPayoutOpen(false);
      fetchData();
      onRefreshWallet();
    } catch (e) {
      console.error(e);
    }
  };

  const getEmbedCode = (zone: Zone) => {
    const host = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    return `<!-- AdVortex Ad Placement: ${zone.name} (${zone.format}) -->
<div id="advortex-${zone.id}"></div>
<script async src="${host}/tag.js" data-zone-id="${zone.id}" data-container="advortex-${zone.id}"></script>`;
  };

  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-slate-400">
          <RefreshCw className="h-5 w-5 animate-spin text-emerald-500" />
          <span>Loading Publisher Hub...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>Publisher Monetization Hub</span>
            <span className="text-xs bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-semibold">
              SSP Monetization
            </span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Monetize your websites, manage high-yield ad zones, and copy fast JavaScript tags with 70% rev-share.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsPayoutOpen(true)}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition"
          >
            <DollarSign className="h-4 w-4 text-emerald-400" />
            Request Payout (${data?.user?.balance.toFixed(2)})
          </button>

          <button
            onClick={() => setIsAddZoneOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-emerald-500/25 transition transform active:scale-95"
          >
            <Plus className="h-4 w-4" />
            Create Ad Zone
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Impressions Served</span>
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <Eye className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white">
            {data?.stats.total_impressions.toLocaleString()}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>Fill Rate: 99.8%</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Clicks Generated</span>
            <div className="p-2 bg-teal-500/10 text-teal-400 rounded-xl">
              <MousePointer className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white">
            {data?.stats.total_clicks.toLocaleString()}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
            <span>High Engagement Traffic</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Net Earnings</span>
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white">
            ${data?.stats.total_earnings.toFixed(2)}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400">
            <span>70% Direct Publisher Cut</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Network eCPM</span>
            <div className="p-2 bg-purple-500/10 text-purple-400 rounded-xl">
              <Zap className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white">
            {data?.stats.average_ecpm}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-purple-400">
            <span>Dynamic Bidding Active</span>
          </div>
        </div>
      </div>

      {/* Websites & Zones split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Websites */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-white flex items-center gap-2">
              <Globe className="h-4 w-4 text-emerald-400" />
              My Websites ({data?.websites.length})
            </h2>
            <button
              onClick={() => setIsAddSiteOpen(true)}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" /> Add Domain
            </button>
          </div>

          <div className="space-y-2.5">
            {data?.websites.map((site) => (
              <div key={site.id} className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between hover:border-slate-700 transition">
                <div>
                  <div className="font-semibold text-white text-sm">{site.domain}</div>
                  <div className="text-xs text-slate-400 capitalize">{site.category} Category</div>
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                  Active
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Ad Zones Table (2 cols) */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <h2 className="font-bold text-white flex items-center gap-2">
              <Layers className="h-4 w-4 text-teal-400" />
              Active Ad Zones ({data?.zones.length})
            </h2>
            <span className="text-xs text-slate-400">70% Platform Rev-Share</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3.5 px-4">Zone & Website</th>
                  <th className="py-3.5 px-4">Format</th>
                  <th className="py-3.5 px-4">Floor Price</th>
                  <th className="py-3.5 px-4">Impressions</th>
                  <th className="py-3.5 px-4">Earnings</th>
                  <th className="py-3.5 px-4 text-right">Embed Tag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data?.zones.map((zone) => (
                  <tr key={zone.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{zone.name}</div>
                      <div className="text-xs text-slate-400">{zone.website_domain || 'Domain'}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-xs font-mono">
                        {zone.format}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-300">
                      ${zone.floor_price.toFixed(2)} CPM
                    </td>

                    <td className="py-3.5 px-4 font-medium text-white">
                      {zone.total_impressions.toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-emerald-400">${zone.total_revenue}</div>
                      <div className="text-xs text-slate-400">{zone.ecpm} eCPM</div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedZone(zone);
                          setIsTagModalOpen(true);
                        }}
                        className="bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ml-auto border border-slate-700 transition"
                      >
                        <Code className="h-3.5 w-3.5 text-emerald-400" />
                        Get Tag
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Embed Tag Modal */}
      {isTagModalOpen && selectedZone && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl animate-scaleUp">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div>
                <h3 className="font-bold text-white">Ad Delivery Tag: {selectedZone.name}</h3>
                <p className="text-xs text-slate-400">Format: {selectedZone.format} • Zone ID: {selectedZone.id}</p>
              </div>
              <button 
                onClick={() => setIsTagModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-300">
                Paste this asynchronous HTML/JS tag snippet into your website HTML where you want this ad unit to appear:
              </p>

              <div className="relative">
                <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs text-emerald-400 font-mono overflow-x-auto whitespace-pre-wrap">
                  {getEmbedCode(selectedZone)}
                </pre>
                <button
                  onClick={() => handleCopyCode(getEmbedCode(selectedZone))}
                  className="absolute top-3 right-3 bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied!' : 'Copy Code'}
                </button>
              </div>

              <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-xs text-blue-300 flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 flex-shrink-0 mt-0.5 text-blue-400" />
                <span>
                  This script is 100% asynchronous and will not block page rendering. It supports popunder triggers, responsive resizing, and automated viewability tracking.
                </span>
              </div>
            </div>

            <div className="p-5 border-t border-slate-800 bg-slate-950/60 flex justify-end">
              <button
                onClick={() => setIsTagModalOpen(false)}
                className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl text-sm font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Zone Modal */}
      {isAddZoneOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-scaleUp">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <h3 className="font-bold text-white">Create New Ad Placement Zone</h3>
              <button 
                onClick={() => setIsAddZoneOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddZone} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Target Website</label>
                <select
                  value={newZoneData.website_id}
                  onChange={e => setNewZoneData({ ...newZoneData, website_id: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                >
                  {data?.websites.map(site => (
                    <option key={site.id} value={site.id}>{site.domain}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Zone Name</label>
                <input
                  type="text"
                  required
                  value={newZoneData.name}
                  onChange={e => setNewZoneData({ ...newZoneData, name: e.target.value })}
                  placeholder="e.g. Article Body 300x250"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Ad Unit Format</label>
                <select
                  value={newZoneData.format}
                  onChange={e => setNewZoneData({ ...newZoneData, format: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="banner_300x250">Medium Rectangle (300x250)</option>
                  <option value="banner_728x90">Leaderboard Header (728x90)</option>
                  <option value="banner_160x600">Wide Skyscraper (160x600)</option>
                  <option value="banner_300x100">Mobile Banner (300x100)</option>
                  <option value="popunder">Popunder (High eCPM)</option>
                  <option value="native">Native Recommendation In-Feed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Floor Price ($ CPM)</label>
                <input
                  type="number"
                  step="0.05"
                  value={newZoneData.floor_price}
                  onChange={e => setNewZoneData({ ...newZoneData, floor_price: e.target.value })}
                  placeholder="0.30"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">Minimum bid required for an ad to win the auction.</p>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddZoneOpen(false)}
                  className="px-4 py-2 text-sm text-slate-400 hover:text-white font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-xl text-sm font-semibold shadow-lg shadow-emerald-500/25 transition"
                >
                  Generate Zone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Website Modal */}
      {isAddSiteOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-scaleUp">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <h3 className="font-bold text-white">Add Publisher Website</h3>
              <button 
                onClick={() => setIsAddSiteOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddWebsite} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Website Domain</label>
                <input
                  type="text"
                  required
                  value={newSiteDomain}
                  onChange={e => setNewSiteDomain(e.target.value)}
                  placeholder="e.g. mycoolblog.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Category</label>
                <select
                  value={newSiteCategory}
                  onChange={e => setNewSiteCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="tech">Tech & Software</option>
                  <option value="gaming">Gaming & Esports</option>
                  <option value="entertainment">Entertainment & Media</option>
                  <option value="crypto">Crypto & Finance</option>
                  <option value="general">General / Other</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddSiteOpen(false)}
                  className="px-4 py-2 text-sm text-slate-400 hover:text-white font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-xl text-sm font-semibold"
                >
                  Add Website
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payout Modal */}
      {isPayoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-scaleUp">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <h3 className="font-bold text-white">Request Publisher Payout</h3>
              <button 
                onClick={() => setIsPayoutOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRequestPayout} className="p-6 space-y-4">
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-semibold uppercase">Current Unpaid Balance</span>
                <span className="text-lg font-bold text-emerald-400">${data?.user?.balance.toFixed(2)}</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Withdrawal Amount ($)</label>
                <input
                  type="number"
                  min="20"
                  max={data?.user?.balance}
                  step="1"
                  required
                  value={payoutAmount}
                  onChange={e => setPayoutAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsPayoutOpen(false)}
                  className="px-4 py-2 text-sm text-slate-400 hover:text-white font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-xl text-sm font-semibold shadow-lg shadow-emerald-500/25 transition"
                >
                  Confirm Payout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
