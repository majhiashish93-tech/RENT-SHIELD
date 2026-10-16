import React, { useState } from 'react';
import { Home, Sparkles, RefreshCw, KeyRound, CheckCircle2, ShieldCheck, Loader2 } from 'lucide-react';

interface TenantEmptyStateProps {
  userName: string;
  userEmail: string;
  onRefresh: () => void;
  onSeedDemo: () => Promise<void>;
}

export const TenantEmptyState: React.FC<TenantEmptyStateProps> = ({
  userName,
  userEmail,
  onRefresh,
  onSeedDemo,
}) => {
  const [isSeeding, setIsSeeding] = useState(false);

  const handleSeed = async () => {
    setIsSeeding(true);
    await onSeedDemo();
    setIsSeeding(false);
  };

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
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300 text-xs font-semibold mb-3">
          <KeyRound className="w-3.5 h-3.5 text-teal-500" />
          <span>Tenant Account Verified &bull; {userEmail}</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white tracking-tight mb-3">
          Welcome, {userName}!
        </h2>

        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed mb-8">
          Your profile is secured by PostgreSQL Row Level Security. However, you currently have <strong>no active property or tenancy contract</strong> linked to your profile in Supabase.
        </p>

        {/* Informational Guidance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left mb-8 max-w-2xl mx-auto">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200/80 dark:border-navy-800">
            <div className="flex items-center gap-2 mb-2 text-slate-900 dark:text-white font-bold text-xs">
              <ShieldCheck className="w-4 h-4 text-teal-500" />
              <span>Option 1: Wait for Landlord Invite</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              When your landlord creates a tenancy for your apartment using your email address (<strong>{userEmail}</strong>), all contract records, rent ledgers, and deposit receipts will appear here automatically.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-teal-50/60 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60">
            <div className="flex items-center gap-2 mb-2 text-teal-900 dark:text-teal-200 font-bold text-xs">
              <Sparkles className="w-4 h-4 text-teal-500" />
              <span>Option 2: Populate Sample Tenancy</span>
            </div>
            <p className="text-xs text-teal-800 dark:text-teal-300 leading-relaxed">
              Instantly create a real database-backed tenancy contract in your Supabase project (Oakwood Manor, Apt 4B) to evaluate live rent payments, utility bills, deposit escrow, and complaint tickets.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={handleSeed}
            disabled={isSeeding}
            className="px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md flex items-center gap-2 transition-all disabled:opacity-50"
          >
            {isSeeding ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating Database Records...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Initialize Real Sample Tenancy</span>
              </>
            )}
          </button>

          <button
            onClick={onRefresh}
            className="px-5 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-750 text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-navy-700 flex items-center gap-2 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Check for Active Tenancy</span>
          </button>
        </div>

        {/* Security assurance */}
        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-navy-800 flex items-center justify-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          <span>Real-time cloud synchronization &bull; Encrypted database queries &bull; Zero placeholder data</span>
        </div>

      </div>
    </div>
  );
};
