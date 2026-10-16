import React, { useState } from 'react';
import { Building2, Sparkles, Plus, Loader2, ShieldCheck } from 'lucide-react';

interface LandlordEmptyStateProps {
  userName: string;
  userEmail: string;
  onOpenCreateProperty: () => void;
  onSeedDemoPortfolio: () => Promise<void>;
}

export const LandlordEmptyState: React.FC<LandlordEmptyStateProps> = ({
  userName,
  userEmail,
  onOpenCreateProperty,
  onSeedDemoPortfolio,
}) => {
  const [isSeeding, setIsSeeding] = useState(false);

  const handleSeed = async () => {
    setIsSeeding(true);
    await onSeedDemoPortfolio();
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
          <Building2 className="w-10 h-10" />
        </div>

        {/* Title & User Greeting */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-navy-850 text-slate-700 dark:text-slate-300 text-xs font-semibold mb-3 border border-slate-200/60 dark:border-navy-700">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-500" />
          <span>Verified Property Owner &bull; {userEmail}</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white tracking-tight mb-3">
          Welcome, {userName}!
        </h2>

        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed mb-8">
          You don&apos;t have any properties registered in your RentShield portfolio yet. Add your first rental building or apartment to start managing units, rent rolls, and tenant leases with live database tracking.
        </p>

        {/* Informational Guidance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left mb-8 max-w-2xl mx-auto">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200/80 dark:border-navy-800">
            <div className="flex items-center gap-2 mb-2 text-slate-900 dark:text-white font-bold text-xs">
              <Plus className="w-4 h-4 text-teal-500" />
              <span>Option 1: Add Custom Property</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Register your real apartment, villa, or commercial building with address, units, monthly rent, and security deposit parameters.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-teal-50/60 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60">
            <div className="flex items-center gap-2 mb-2 text-teal-900 dark:text-teal-200 font-bold text-xs">
              <Sparkles className="w-4 h-4 text-teal-500" />
              <span>Option 2: Starter Demo Portfolio</span>
            </div>
            <p className="text-xs text-teal-800 dark:text-teal-300 leading-relaxed">
              Instantly create a real starter property with 2 units in Bengaluru into your live Supabase database to explore all landlord capabilities.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onOpenCreateProperty}
            className="px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md flex items-center gap-2 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Property</span>
          </button>

          <button
            onClick={handleSeed}
            disabled={isSeeding}
            className="px-5 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-750 text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-navy-700 flex items-center gap-2 transition-all disabled:opacity-50"
          >
            {isSeeding ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-teal-500" />
                <span>Creating Portfolio in Database...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-teal-500" />
                <span>Load Starter Demo Setup</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};
