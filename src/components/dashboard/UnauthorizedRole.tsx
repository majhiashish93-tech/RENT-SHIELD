import React from 'react';
import { ShieldX, ArrowRight, LogOut, ArrowLeft } from 'lucide-react';
import type { UserRole } from '../../types';

interface UnauthorizedRoleProps {
  currentRole: UserRole;
  attemptedRole: UserRole;
  onGoToCorrectDashboard: () => void;
  onSignOut: () => void;
  onBackToHome: () => void;
}

export const UnauthorizedRole: React.FC<UnauthorizedRoleProps> = ({
  currentRole,
  attemptedRole,
  onGoToCorrectDashboard,
  onSignOut,
  onBackToHome,
}) => {
  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-navy-900 rounded-2xl shadow-elevated border border-rose-200 dark:border-rose-900/60 p-8 text-center animate-fadeIn">
        
        <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-4 border border-rose-200 dark:border-rose-800">
          <ShieldX className="w-8 h-8" />
        </div>

        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
          Role Access Restriction
        </h2>

        <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
          You are currently signed in as a <span className="font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wide px-1.5 py-0.5 bg-teal-50 dark:bg-teal-950/60 rounded border border-teal-200 dark:border-teal-800">{currentRole}</span>.
        </p>

        <div className="bg-slate-50 dark:bg-navy-850 p-3.5 rounded-xl border border-slate-200 dark:border-navy-800 text-xs text-slate-600 dark:text-slate-300 mb-6 text-left space-y-1">
          <p className="font-semibold text-slate-800 dark:text-slate-100">
            • Attempted Section: <span className="capitalize">{attemptedRole} Dashboard</span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            RentShield separates Tenant and Landlord dashboards to maintain data privacy and strict tenant protection records.
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            onClick={onGoToCorrectDashboard}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
          >
            <span>Switch to {currentRole === 'tenant' ? 'Tenant' : 'Landlord'} Dashboard</span>
            <ArrowRight className="w-4 h-4 text-teal-400 dark:text-white" />
          </button>

          <button
            onClick={onSignOut}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition-all"
          >
            <LogOut className="w-4 h-4 text-rose-500" />
            <span>Sign Out & Switch Account</span>
          </button>

          <button
            onClick={onBackToHome}
            className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors pt-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Landing Page</span>
          </button>
        </div>

      </div>
    </div>
  );
};
