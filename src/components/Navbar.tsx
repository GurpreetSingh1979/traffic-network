'use client';

import React from 'react';
import { 
  BarChart3, 
  Layers, 
  ShieldCheck, 
  PlaySquare, 
  Wallet, 
  Plus, 
  Zap,
  Globe
} from 'lucide-react';

interface NavbarProps {
  activeTab: 'advertiser' | 'publisher' | 'admin' | 'playground';
  setActiveTab: (tab: 'advertiser' | 'publisher' | 'admin' | 'playground') => void;
  walletBalance: number;
  onOpenTopup: () => void;
}

export default function Navbar({
  activeTab,
  setActiveTab,
  walletBalance,
  onOpenTopup,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/90 backdrop-blur-md text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-amber-500 via-orange-600 to-rose-600 flex items-center justify-center shadow-lg shadow-orange-500/20">
            <Zap className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-400">
                AdVortex
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30">
                Ad Exchange
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">TrafficJunky-Grade Programmatic Engine</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-900/80 p-1.5 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('advertiser')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'advertiser'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Advertiser DSP
          </button>

          <button
            onClick={() => setActiveTab('publisher')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'publisher'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Layers className="h-4 w-4" />
            Publisher SSP
          </button>

          <button
            onClick={() => setActiveTab('admin')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'admin'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            Admin Exchange
          </button>

          <button
            onClick={() => setActiveTab('playground')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'playground'
                ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-sm ring-2 ring-orange-500/40'
                : 'text-orange-400 hover:text-orange-300 hover:bg-orange-950/40'
            }`}
          >
            <PlaySquare className="h-4 w-4" />
            Live Demo Site
          </button>
        </nav>

        {/* Right Wallet & Actions */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl">
            <Wallet className="h-4 w-4 text-emerald-400" />
            <div className="text-right">
              <div className="text-[10px] text-slate-400 font-semibold uppercase leading-none">Advertiser Balance</div>
              <div className="text-sm font-bold text-white leading-tight">
                ${walletBalance.toFixed(2)}
              </div>
            </div>
            <button
              onClick={onOpenTopup}
              title="Deposit Funds"
              className="ml-1 p-1 rounded-md bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile tabs */}
      <div className="md:hidden flex border-t border-slate-800 overflow-x-auto py-2 px-4 gap-2 bg-slate-950">
        <button
          onClick={() => setActiveTab('advertiser')}
          className={`text-xs px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
            activeTab === 'advertiser' ? 'bg-blue-600 text-white' : 'text-slate-400'
          }`}
        >
          Advertiser
        </button>
        <button
          onClick={() => setActiveTab('publisher')}
          className={`text-xs px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
            activeTab === 'publisher' ? 'bg-emerald-600 text-white' : 'text-slate-400'
          }`}
        >
          Publisher
        </button>
        <button
          onClick={() => setActiveTab('admin')}
          className={`text-xs px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
            activeTab === 'admin' ? 'bg-purple-600 text-white' : 'text-slate-400'
          }`}
        >
          Admin
        </button>
        <button
          onClick={() => setActiveTab('playground')}
          className={`text-xs px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
            activeTab === 'playground' ? 'bg-orange-600 text-white' : 'text-orange-400'
          }`}
        >
          Live Demo
        </button>
      </div>
    </header>
  );
}
