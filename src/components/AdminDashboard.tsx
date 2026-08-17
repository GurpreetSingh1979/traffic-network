'use client';

import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Activity, 
  DollarSign, 
  Users, 
  Layers, 
  Eye, 
  MousePointer, 
  CheckCircle, 
  XCircle, 
  Play, 
  RefreshCw, 
  Zap, 
  Server,
  Globe,
  Radio
} from 'lucide-react';

interface AdminData {
  stats: {
    total_impressions: number;
    total_clicks: number;
    total_gross_spend: number;
    total_publisher_payouts: number;
    platform_profit: number;
    active_campaigns: number;
    active_zones: number;
    total_advertisers: number;
    total_publishers: number;
  };
  recent_activity: Array<{
    id: string;
    created_at: string;
    cost: number;
    publisher_revenue: number;
    platform_fee: number;
    country: string;
    device: string;
    os: string;
    campaign_name: string;
    zone_name: string;
    format: string;
    advertiser_name: string;
    publisher_name: string;
  }>;
  creatives: Array<{
    id: string;
    campaign_name: string;
    advertiser_name: string;
    title: string;
    format: string;
    image_url: string;
    destination_url: string;
    headline: string;
    status: 'approved' | 'pending' | 'rejected';
  }>;
}

interface AdminProps {
  onRefreshWallet: () => void;
}

export default function AdminDashboard({ onRefreshWallet }: AdminProps) {
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [simMessage, setSimMessage] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin');
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSimulateTraffic = async () => {
    try {
      setSimulating(true);
      setSimMessage(null);
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'simulate_traffic', count: 30 })
      });
      const json = await res.json();
      if (json.success) {
        setSimMessage(json.message);
        fetchData();
        onRefreshWallet();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSimulating(false);
    }
  };

  const handleModerate = async (creativeId: string, status: 'approved' | 'rejected') => {
    try {
      await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'moderate_creative', creative_id: creativeId, status })
      });
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-slate-400">
          <RefreshCw className="h-5 w-5 animate-spin text-purple-500" />
          <span>Loading Platform Admin...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header & Simulator CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>Exchange & Platform Operations</span>
            <span className="text-xs bg-purple-500/20 text-purple-400 border border-purple-500/30 px-2.5 py-0.5 rounded-full font-semibold">
              Super Admin
            </span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Global ledger oversight, creative moderation compliance, and real-time programmatic ad server telemetry.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            className="p-2.5 rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:text-white hover:border-slate-700 transition"
          >
            <RefreshCw className="h-4 w-4" />
          </button>

          <button
            onClick={handleSimulateTraffic}
            disabled={simulating}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-purple-500/25 transition transform active:scale-95 disabled:opacity-50"
          >
            <Zap className={`h-4 w-4 ${simulating ? 'animate-bounce' : ''}`} />
            {simulating ? 'Simulating 30 Hits...' : '⚡ Simulate Live Traffic'}
          </button>
        </div>
      </div>

      {/* Simulator banner alert if triggered */}
      {simMessage && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center justify-between text-sm text-emerald-400 animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 flex-shrink-0" />
            <span>{simMessage}</span>
          </div>
          <button onClick={() => setSimMessage(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Gross Network Spend</span>
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-xl">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white">
            ${data?.stats.total_gross_spend.toFixed(2)}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
            <span>Advertiser Deposits Billed</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Publisher Revenue (70%)</span>
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white">
            ${data?.stats.total_publisher_payouts.toFixed(2)}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400">
            <span>Distributed to Publishers</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Platform Net Profit (30%)</span>
            <div className="p-2 bg-purple-500/10 text-purple-400 rounded-xl">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white">
            ${data?.stats.platform_profit.toFixed(2)}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-purple-400 font-medium">
            <span>Network Margin</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Exchange Capacity</span>
            <div className="p-2 bg-pink-500/10 text-pink-400 rounded-xl">
              <Server className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-white">
            {data?.stats.active_campaigns} Camps / {data?.stats.active_zones} Zones
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-pink-400">
            <span>{data?.stats.total_impressions} Total Delivered</span>
          </div>
        </div>
      </div>

      {/* Grid: Live Feed & Creatives Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Real-Time Telemetry Stream */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col h-[520px]">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-emerald-400 animate-pulse" />
              <h2 className="font-bold text-white text-base">Real-Time Ad Auction Stream</h2>
            </div>
            <span className="text-xs text-slate-400 font-mono">Live Sub-50ms Log</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60 font-mono text-xs mt-3 pr-2 space-y-2">
            {data?.recent_activity.map((act) => (
              <div key={act.id} className="pt-2 pb-2 flex items-center justify-between hover:bg-slate-800/40 p-2 rounded-lg transition">
                <div className="space-y-0.5 truncate max-w-[280px]">
                  <div className="text-white font-semibold flex items-center gap-1.5 truncate">
                    <span className="px-1.5 py-0.2 rounded bg-slate-800 text-blue-400 text-[10px]">{act.country}</span>
                    <span className="truncate">{act.campaign_name}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    Zone: {act.zone_name} • {act.format}
                  </div>
                </div>

                <div className="text-right flex-shrink-0">
                  <div className="text-emerald-400 font-bold">+${act.cost.toFixed(4)}</div>
                  <div className="text-[10px] text-slate-400">Fee: ${act.platform_fee.toFixed(4)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Creative Moderation Queue */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col h-[520px]">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-purple-400" />
              <h2 className="font-bold text-white text-base">Creative Compliance Queue</h2>
            </div>
            <span className="text-xs text-slate-400">{data?.creatives.length} Creatives</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60 mt-3 pr-2 space-y-2">
            {data?.creatives.map((cr) => (
              <div key={cr.id} className="pt-3 pb-3 flex items-center justify-between hover:bg-slate-800/30 p-2 rounded-xl transition">
                <div className="flex items-center gap-3 truncate max-w-[260px]">
                  {cr.image_url ? (
                    <img src={cr.image_url} alt="" className="h-12 w-12 rounded-lg object-cover border border-slate-700 bg-slate-800 flex-shrink-0" />
                  ) : (
                    <div className="h-12 w-12 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 text-xs font-bold flex-shrink-0">
                      POP
                    </div>
                  )}
                  <div className="truncate">
                    <div className="font-semibold text-white text-xs truncate">{cr.headline || cr.title}</div>
                    <div className="text-[11px] text-slate-400 truncate">{cr.advertiser_name}</div>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                      {cr.format}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                    cr.status === 'approved'
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  }`}>
                    {cr.status}
                  </span>

                  {cr.status !== 'approved' && (
                    <button
                      onClick={() => handleModerate(cr.id, 'approved')}
                      className="p-1.5 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white rounded-lg transition"
                      title="Approve"
                    >
                      <CheckCircle className="h-4 w-4" />
                    </button>
                  )}

                  {cr.status !== 'rejected' && (
                    <button
                      onClick={() => handleModerate(cr.id, 'rejected')}
                      className="p-1.5 bg-rose-600/20 hover:bg-rose-600 text-rose-400 hover:text-white rounded-lg transition"
                      title="Reject"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
