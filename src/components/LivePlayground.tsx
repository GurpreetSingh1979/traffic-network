'use client';

import React, { useState, useEffect } from 'react';
import { 
  Play, 
  RotateCw, 
  Globe, 
  Smartphone, 
  Monitor, 
  ExternalLink, 
  Info, 
  CheckCircle2, 
  Sparkles,
  MousePointerClick,
  Layers
} from 'lucide-react';

interface AdPayload {
  found: boolean;
  impression_id?: string;
  campaign?: {
    id: string;
    name: string;
    pricing_model: string;
    bid_amount: number;
    winning_ecpm: string;
  };
  creative?: {
    id: string;
    title: string;
    format: string;
    image_url: string;
    headline: string;
    body_text: string;
    destination_url: string;
    click_url: string;
  };
  zone?: {
    id: string;
    name: string;
    format: string;
  };
  message?: string;
}

interface PlaygroundProps {
  onRefreshWallet: () => void;
}

export default function LivePlayground({ onRefreshWallet }: PlaygroundProps) {
  const [selectedCountry, setSelectedCountry] = useState('US');
  const [selectedDevice, setSelectedDevice] = useState('desktop');

  // Ad Slot states
  const [topLeaderboard, setTopLeaderboard] = useState<AdPayload | null>(null);
  const [sidebarRectangle, setSidebarRectangle] = useState<AdPayload | null>(null);
  const [towerSkyscraper, setTowerSkyscraper] = useState<AdPayload | null>(null);
  const [nativeWidget, setNativeWidget] = useState<AdPayload | null>(null);
  const [popunderData, setPopunderData] = useState<AdPayload | null>(null);

  const [loading, setLoading] = useState(false);
  const [popTriggered, setPopTriggered] = useState(false);

  const fetchAd = async (zoneId: string): Promise<AdPayload | null> => {
    try {
      const res = await fetch(
        `/api/serve?zone_id=${zoneId}&country=${selectedCountry}&device=${selectedDevice}`
      );
      return await res.json();
    } catch (e) {
      console.error('Failed to load ad slot:', zoneId, e);
      return null;
    }
  };

  const loadAllAds = async () => {
    setLoading(true);
    try {
      const [lb, rect, sky, nat, pop] = await Promise.all([
        fetchAd('zone-728x90'),
        fetchAd('zone-300x250'),
        fetchAd('zone-160x600'),
        fetchAd('zone-native'),
        fetchAd('zone-popunder')
      ]);

      setTopLeaderboard(lb);
      setSidebarRectangle(rect);
      setTowerSkyscraper(sky);
      setNativeWidget(nat);
      setPopunderData(pop);
      setPopTriggered(false);
    } finally {
      setLoading(false);
      onRefreshWallet();
    }
  };

  useEffect(() => {
    loadAllAds();
  }, [selectedCountry, selectedDevice]);

  const handleArticleClick = () => {
    if (popunderData?.found && popunderData.creative && !popTriggered) {
      setPopTriggered(true);
      window.open(popunderData.creative.click_url, '_blank');
      setTimeout(onRefreshWallet, 600);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Simulation Controls Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-emerald-400 animate-ping" />
              <h2 className="text-lg font-bold text-white">Live Publisher Test Environment</h2>
              <span className="text-xs bg-orange-500/20 text-orange-400 border border-orange-500/30 px-2 py-0.5 rounded-full font-semibold">
                Mock Website
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Test how real ads render on publisher websites, test Geo & Device targeting, and click ads to verify wallet debits and publisher credits in real time.
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Geo Selector */}
            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
              <Globe className="h-4 w-4 text-blue-400" />
              <span className="text-xs text-slate-400">Visitor Geo:</span>
              <select
                value={selectedCountry}
                onChange={e => setSelectedCountry(e.target.value)}
                className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
              >
                <option value="US" className="bg-slate-900">🇺🇸 United States (US)</option>
                <option value="CA" className="bg-slate-900">🇨🇦 Canada (CA)</option>
                <option value="GB" className="bg-slate-900">🇬🇧 United Kingdom (GB)</option>
                <option value="DE" className="bg-slate-900">🇩🇪 Germany (DE)</option>
                <option value="IN" className="bg-slate-900">🇮🇳 India (IN)</option>
                <option value="JP" className="bg-slate-900">🇯🇵 Japan (JP)</option>
              </select>
            </div>

            {/* Device Selector */}
            <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 p-1 rounded-xl">
              <button
                onClick={() => setSelectedDevice('desktop')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  selectedDevice === 'desktop' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" /> Desktop
              </button>
              <button
                onClick={() => setSelectedDevice('mobile')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  selectedDevice === 'mobile' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" /> Mobile
              </button>
            </div>

            {/* Refresh button */}
            <button
              onClick={loadAllAds}
              disabled={loading}
              className="flex items-center gap-1.5 bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-lg shadow-orange-500/20 transition disabled:opacity-50"
            >
              <RotateCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Re-Trigger Auction
            </button>
          </div>
        </div>
      </div>

      {/* Popunder Status Indicator */}
      {popunderData?.found && popunderData.creative && (
        <div className="p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-xl flex items-center justify-between text-xs text-indigo-300">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <span>
              <strong>Popunder Ready:</strong> Click anywhere on the article below to trigger the popunder window ({popunderData.campaign?.name})
            </span>
          </div>
          <span className="font-semibold text-indigo-400">
            {popTriggered ? '✓ Popunder Fired' : 'Awaiting First Click'}
          </span>
        </div>
      )}

      {/* Simulated Publisher Website Wrapper */}
      <div 
        onClick={handleArticleClick}
        className="bg-slate-950 border-2 border-slate-800 rounded-3xl overflow-hidden shadow-2xl transition cursor-default"
      >
        {/* Fake Browser Toolbar */}
        <div className="bg-slate-900/90 px-4 py-3 border-b border-slate-800 flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-rose-500/80" />
            <span className="h-3 w-3 rounded-full bg-amber-500/80" />
            <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
          </div>
          <div className="flex-1 bg-slate-950/80 border border-slate-800/80 px-3 py-1 rounded-lg text-xs text-slate-400 font-mono flex items-center justify-between max-w-md">
            <span>https://viralstreams.net/tech/quantum-computing-breakthrough</span>
            <span className="text-[10px] text-emerald-400">🔒 SSL</span>
          </div>
        </div>

        {/* Mock Website Content Area */}
        <div className="p-6 md:p-8 bg-slate-950 text-slate-100 space-y-8">
          
          {/* Header & Logo */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="text-xl font-black tracking-tight text-white flex items-center gap-2">
              <span className="bg-gradient-to-r from-red-500 to-orange-500 px-2 py-0.5 rounded text-white text-sm">
                VIRAL
              </span>
              <span>STREAMS & TECH</span>
            </div>
            <div className="text-xs text-slate-400 hidden sm:flex gap-4">
              <span className="hover:text-white cursor-pointer">Technology</span>
              <span className="hover:text-white cursor-pointer">Gaming</span>
              <span className="hover:text-white cursor-pointer">Reviews</span>
              <span className="hover:text-white cursor-pointer">Cybersecurity</span>
            </div>
          </div>

          {/* 1. TOP LEADERBOARD AD (728x90) */}
          <div className="flex flex-col items-center justify-center p-3 bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl">
            <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2 flex items-center gap-1">
              <span>Header Placement (728x90)</span>
              {topLeaderboard?.campaign && (
                <span className="text-blue-400 font-normal">
                  • Won by {topLeaderboard.campaign.name} (${topLeaderboard.campaign.winning_ecpm} eCPM)
                </span>
              )}
            </div>

            {topLeaderboard?.found && topLeaderboard.creative ? (
              <a
                href={topLeaderboard.creative.click_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setTimeout(onRefreshWallet, 600)}
                className="group relative overflow-hidden rounded-xl border border-slate-700 block shadow-lg hover:ring-2 hover:ring-blue-500 transition max-w-full"
                style={{ width: '728px', height: '90px' }}
              >
                <img
                  src={topLeaderboard.creative.image_url}
                  alt=""
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-2.5">
                  <div className="text-xs font-bold text-white drop-shadow truncate">
                    {topLeaderboard.creative.headline}
                  </div>
                </div>
                <span className="absolute top-1.5 right-1.5 bg-black/70 text-[9px] font-semibold text-slate-300 px-1.5 py-0.5 rounded">
                  Sponsored
                </span>
              </a>
            ) : (
              <div className="h-[90px] w-full max-w-[728px] bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-center text-xs text-slate-500 font-mono">
                No matching ad filled for 728x90 (Bid below floor or targeting mismatch)
              </div>
            )}
          </div>

          {/* Article & Sidebar Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left 2 Cols: Main Article */}
            <div className="lg:col-span-2 space-y-6">
              <div>
                <span className="text-xs font-bold uppercase text-orange-400 tracking-wider">Cybersecurity & Hardware</span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1 leading-tight">
                  New Quantum Encryption Protocols Shield High-Frequency Trading Systems
                </h1>
                <div className="flex items-center gap-3 text-xs text-slate-400 mt-3">
                  <span>By Alex Mercer</span>
                  <span>•</span>
                  <span>August 17, 2026</span>
                  <span>•</span>
                  <span>4 min read</span>
                </div>
              </div>

              <div className="prose prose-invert max-w-none text-slate-300 text-sm leading-relaxed space-y-4">
                <p>
                  In a major breakthrough for distributed financial networks and high-throughput communication channels, researchers have unveiled a zero-latency encryption standard designed to resist quantum decryption vectors.
                </p>
                <p>
                  Digital privacy platforms and programmatic exchanges have begun rapid stress-testing across cloud edge locations, providing immediate performance gains while ensuring absolute security against packet interception.
                </p>
              </div>

              {/* 4. IN-FEED NATIVE AD RECOMMENDATION */}
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                  You Might Also Like (In-Feed Native Widget)
                </span>
                
                {nativeWidget?.found && nativeWidget.creative ? (
                  <a
                    href={nativeWidget.creative.click_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setTimeout(onRefreshWallet, 600)}
                    className="flex flex-col sm:flex-row items-center gap-4 p-3 rounded-xl bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 transition group"
                  >
                    <img
                      src={nativeWidget.creative.image_url}
                      alt=""
                      className="w-full sm:w-36 h-24 object-cover rounded-lg flex-shrink-0 group-hover:scale-105 transition"
                    />
                    <div>
                      <span className="text-[10px] uppercase font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                        Promoted
                      </span>
                      <h4 className="text-sm font-bold text-white mt-1 group-hover:text-blue-400 transition">
                        {nativeWidget.creative.headline}
                      </h4>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                        {nativeWidget.creative.body_text}
                      </p>
                    </div>
                  </a>
                ) : (
                  <div className="p-4 text-center text-xs text-slate-500 font-mono">
                    Native Widget Slot
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: 300x250 & 160x600 Ad Slots */}
            <div className="space-y-6 flex flex-col items-center">
              
              {/* 2. SIDEBAR RECTANGLE AD (300x250) */}
              <div className="p-3 bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl flex flex-col items-center">
                <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2 flex items-center gap-1">
                  <span>Sidebar (300x250)</span>
                  {sidebarRectangle?.campaign && (
                    <span className="text-blue-400 font-normal">
                      • ${sidebarRectangle.campaign.winning_ecpm} eCPM
                    </span>
                  )}
                </div>

                {sidebarRectangle?.found && sidebarRectangle.creative ? (
                  <a
                    href={sidebarRectangle.creative.click_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setTimeout(onRefreshWallet, 600)}
                    className="group relative overflow-hidden rounded-xl border border-slate-700 block shadow-lg hover:ring-2 hover:ring-blue-500 transition"
                    style={{ width: '300px', height: '250px' }}
                  >
                    <img
                      src={sidebarRectangle.creative.image_url}
                      alt=""
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent flex flex-col justify-end p-3.5">
                      <div className="text-xs font-bold text-white leading-snug drop-shadow line-clamp-2">
                        {sidebarRectangle.creative.headline}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-1 line-clamp-1">
                        {sidebarRectangle.creative.body_text}
                      </div>
                    </div>
                    <span className="absolute top-2 right-2 bg-black/70 text-[9px] font-semibold text-slate-300 px-1.5 py-0.5 rounded">
                      Ad
                    </span>
                  </a>
                ) : (
                  <div className="h-[250px] w-[300px] bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-center text-xs text-slate-500 font-mono text-center p-4">
                    300x250 Medium Rectangle Slot
                  </div>
                )}
              </div>

              {/* 3. SKYSCRAPER TOWER (160x600) */}
              <div className="p-3 bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl flex flex-col items-center">
                <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2 flex items-center gap-1">
                  <span>Skyscraper (160x600)</span>
                </div>

                {towerSkyscraper?.found && towerSkyscraper.creative ? (
                  <a
                    href={towerSkyscraper.creative.click_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setTimeout(onRefreshWallet, 600)}
                    className="group relative overflow-hidden rounded-xl border border-slate-700 block shadow-lg hover:ring-2 hover:ring-blue-500 transition"
                    style={{ width: '160px', height: '600px' }}
                  >
                    <img
                      src={towerSkyscraper.creative.image_url}
                      alt=""
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent flex flex-col justify-end p-3">
                      <div className="text-xs font-bold text-white leading-snug drop-shadow">
                        {towerSkyscraper.creative.headline}
                      </div>
                    </div>
                    <span className="absolute top-2 right-2 bg-black/70 text-[9px] font-semibold text-slate-300 px-1.5 py-0.5 rounded">
                      Ad
                    </span>
                  </a>
                ) : (
                  <div className="h-[600px] w-[160px] bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-center text-xs text-slate-500 font-mono text-center p-2">
                    160x600 Tower
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
