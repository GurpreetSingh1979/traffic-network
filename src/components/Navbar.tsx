'use client';

import React, { useState } from 'react';
import { 
  BarChart3, 
  Layers, 
  ShieldCheck, 
  PlaySquare, 
  Wallet, 
  Plus, 
  Zap,
  User,
  LogOut,
  ChevronDown,
  LogIn,
  UserPlus,
  RefreshCw
} from 'lucide-react';

interface NavbarProps {
  activeTab: 'advertiser' | 'publisher' | 'admin' | 'playground';
  setActiveTab: (tab: 'advertiser' | 'publisher' | 'admin' | 'playground') => void;
  walletBalance: number;
  onOpenTopup: () => void;
  currentUser: any | null;
  onOpenAuthModal: (mode: 'login' | 'register') => void;
  onLogout: () => void;
  onSwitchDemo: (role: 'advertiser' | 'publisher' | 'admin') => void;
}

export default function Navbar({
  activeTab,
  setActiveTab,
  walletBalance,
  onOpenTopup,
  currentUser,
  onOpenAuthModal,
  onLogout,
  onSwitchDemo,
}: NavbarProps) {
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'advertiser':
        return <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">Advertiser</span>;
      case 'publisher':
        return <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">Publisher</span>;
      case 'admin':
        return <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">Admin</span>;
      default:
        return null;
    }
  };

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
          {/* Balance Widget */}
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl">
            <Wallet className="h-4 w-4 text-emerald-400" />
            <div className="text-right">
              <div className="text-[10px] text-slate-400 font-semibold uppercase leading-none">
                {currentUser?.role === 'publisher' ? 'Publisher Balance' : 'Advertiser Balance'}
              </div>
              <div className="text-sm font-bold text-white leading-tight">
                ${walletBalance.toFixed(2)}
              </div>
            </div>
            {currentUser?.role !== 'publisher' && (
              <button
                onClick={onOpenTopup}
                title="Deposit Funds"
                className="ml-1 p-1 rounded-md bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* User Account / Auth Dropdown */}
          {currentUser ? (
            <div className="relative">
              <button
                onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 px-3 py-1.5 rounded-xl transition"
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-orange-500 to-indigo-600 flex items-center justify-center text-xs font-bold text-white uppercase">
                  {currentUser.name ? currentUser.name[0] : 'U'}
                </div>
                <div className="hidden lg:block text-left">
                  <div className="text-xs font-bold text-white leading-tight flex items-center gap-1.5">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] text-slate-400 leading-none">
                    {currentUser.email}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
              </button>

              {/* Profile Dropdown Menu */}
              {isProfileDropdownOpen && (
                <div 
                  className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-2 z-50 animate-fadeIn"
                  onMouseLeave={() => setIsProfileDropdownOpen(false)}
                >
                  <div className="p-3 border-b border-slate-800 mb-2">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-white truncate max-w-[140px]">{currentUser.name}</span>
                      {getRoleBadge(currentUser.role)}
                    </div>
                    <span className="text-[11px] text-slate-400 block truncate">{currentUser.email}</span>
                    {currentUser.company && (
                      <span className="text-[10px] text-orange-400 font-medium mt-1 block">{currentUser.company}</span>
                    )}
                  </div>

                  <div className="px-2 py-1 text-[10px] uppercase font-bold text-slate-500">
                    Switch Active Demo Role
                  </div>

                  <div className="space-y-1 mb-2">
                    <button
                      onClick={() => {
                        onSwitchDemo('advertiser');
                        setIsProfileDropdownOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white flex items-center gap-2 transition"
                    >
                      <BarChart3 className="w-3.5 h-3.5 text-blue-400" />
                      <span>Switch to Demo Advertiser</span>
                    </button>
                    <button
                      onClick={() => {
                        onSwitchDemo('publisher');
                        setIsProfileDropdownOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white flex items-center gap-2 transition"
                    >
                      <Layers className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Switch to Demo Publisher</span>
                    </button>
                    <button
                      onClick={() => {
                        onSwitchDemo('admin');
                        setIsProfileDropdownOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white flex items-center gap-2 transition"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                      <span>Switch to Demo Admin</span>
                    </button>
                  </div>

                  <div className="border-t border-slate-800 pt-1">
                    <button
                      onClick={() => {
                        setIsProfileDropdownOpen(false);
                        onLogout();
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenAuthModal('login')}
                className="px-3 py-1.5 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white flex items-center gap-1.5 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
              <button
                onClick={() => onOpenAuthModal('register')}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 text-xs font-bold text-white flex items-center gap-1.5 shadow-md shadow-orange-500/20 transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register</span>
              </button>
            </div>
          )}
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
