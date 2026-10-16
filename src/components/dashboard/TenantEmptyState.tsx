import React from 'react';
import { Home, RefreshCw, KeyRound, ShieldCheck, Plus, Building2 } from 'lucide-react';

interface TenantEmptyStateProps {
  userName: string;
  userEmail: string;
  onRefresh: () => void;
  onRegisterRental: () => void;
}

export const TenantEmptyState: React.FC<TenantEmptyStateProps> = ({
  userName,
  userEmail,
  onRefresh,
  onRegisterRental,
}) => {
  return (
    <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6">
      <div className="bg-white dark:bg-navy-900 rounded-3xl p-8 sm:p-12 shadow-card border border-slate-200 dark:border-navy-800 text-center relative overflow-hidden">
        
        {/* Glow backdrop */}
        <div className="absolute top-0 right-1/4 w-72 h-72 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Central Icon */}
        <div className="w-20 h-20 rounded-3xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto mb-6 shadow-sm">
          <Home className="w-10 h-10" />
        </div>

        {/* Title & User Greeting */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-navy-850 text-slate-700 dark:text-slate-300 text-xs font-semibold mb-3 border border-slate-200/60 dark:border-navy-750">
          <KeyRound className="w-3.5 h-3.5 text-teal-500" />
          <span>Tenant Account Verified &bull; {userEmail}</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white tracking-tight mb-3">
          Welcome, {userName}!
        </h2>

        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed mb-8">
          Your profile is secured in Supabase with PostgreSQL Row-Level Security. To begin tracking rent ledgers, invoices, and utility splits, connect your rental contract below.
        </p>

        {/* Guidance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left mb-8 max-w-2xl mx-auto">
          {/* Card 1: Register Agreement Directly */}
          <div className="p-5 rounded-2xl bg-teal-50/60 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2 text-teal-900 dark:text-teal-200 font-bold text-xs">
                <Plus className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>Option 1: Register Your Rental Agreement</span>
              </div>
              <p className="text-xs text-teal-800 dark:text-teal-300 leading-relaxed mb-4">
                Enter your apartment details, agreed monthly rent, and security deposit to start tracking payments, maintenance tickets, and receipts right away.
              </p>
            </div>
            <button
              onClick={onRegisterRental}
              className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register Lease Agreement</span>
            </button>
          </div>

          {/* Card 2: Connected by Landlord */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200/80 dark:border-navy-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2 text-slate-900 dark:text-white font-bold text-xs">
                <Building2 className="w-4 h-4 text-teal-500" />
                <span>Option 2: Connected by Your Landlord</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
                If your landlord already uses RentShield, ask them to add your email (<strong>{userEmail}</strong>). Once linked, your property details and rent schedule will appear here automatically.
              </p>
            </div>
            <button
              onClick={onRefresh}
              className="w-full py-2.5 px-4 bg-slate-200 dark:bg-navy-800 hover:bg-slate-300 dark:hover:bg-navy-750 text-slate-800 dark:text-slate-200 font-semibold text-xs rounded-xl border border-slate-300 dark:border-navy-700 flex items-center justify-center gap-2 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Check for Active Tenancy</span>
            </button>
          </div>
        </div>

        {/* Security assurance */}
        <div className="pt-4 border-t border-slate-100 dark:border-navy-800 flex items-center justify-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Real-time cloud database &bull; Encrypted transactions &bull; Mutual audit protection</span>
        </div>

      </div>
    </div>
  );
};
