import React from 'react';
import { Building2, Plus, ShieldCheck } from 'lucide-react';

interface LandlordEmptyStateProps {
  userName: string;
  userEmail: string;
  onOpenCreateProperty: () => void;
}

export const LandlordEmptyState: React.FC<LandlordEmptyStateProps> = ({
  userName,
  userEmail,
  onOpenCreateProperty,
}) => {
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
          You don&apos;t have any properties registered in your RentShield portfolio yet. Add your rental building or flat to begin tracking rent rolls, connecting tenants, and dispatching maintenance tickets.
        </p>

        {/* How It Works 3-Step Guide */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left mb-8 max-w-3xl mx-auto">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200/80 dark:border-navy-800">
            <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400 font-bold text-xs flex items-center justify-center mb-2.5">
              1
            </div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-1">
              Add Your Property
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Register your apartment, residential building, or villa with city, address, and rental parameters.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200/80 dark:border-navy-800">
            <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400 font-bold text-xs flex items-center justify-center mb-2.5">
              2
            </div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-1">
              Connect Tenant Accounts
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Link tenants by their registered RentShield email address to activate their monthly lease and rent ledger.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200/80 dark:border-navy-800">
            <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400 font-bold text-xs flex items-center justify-center mb-2.5">
              3
            </div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-1">
              Automate Collections
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Track dues, issue digital receipts, allocate shared utility bills, and resolve tenant complaints in real time.
            </p>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-center">
          <button
            onClick={onOpenCreateProperty}
            className="px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md flex items-center gap-2 transition-all hover:shadow-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Register First Property</span>
          </button>
        </div>

      </div>
    </div>
  );
};
