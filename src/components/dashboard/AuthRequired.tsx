import React from 'react';
import { ShieldAlert, LogIn, ArrowLeft, UserPlus } from 'lucide-react';
import type { UserRole } from '../../types';

interface AuthRequiredProps {
  attemptedRole?: UserRole;
  onOpenLogin: (role?: UserRole) => void;
  onOpenSignup: (role?: UserRole) => void;
  onBackToHome: () => void;
}

export const AuthRequired: React.FC<AuthRequiredProps> = ({
  attemptedRole = 'tenant',
  onOpenLogin,
  onOpenSignup,
  onBackToHome,
}) => {
  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-navy-900 rounded-2xl shadow-elevated border border-slate-200 dark:border-navy-800 p-8 text-center animate-fadeIn">
        
        <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-4 border border-amber-200 dark:border-amber-800">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
          Authentication Required
        </h2>

        <p className="text-xs text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
          The <span className="font-semibold text-slate-900 dark:text-white capitalize">{attemptedRole} Dashboard</span> is a protected route. Please sign in to your RentShield account or register a new account to view your records.
        </p>

        <div className="space-y-2.5">
          <button
            onClick={() => onOpenLogin(attemptedRole)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In to Your Account</span>
          </button>

          <button
            onClick={() => onOpenSignup(attemptedRole)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition-all"
          >
            <UserPlus className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>Create a {attemptedRole === 'tenant' ? 'Tenant' : 'Landlord'} Account</span>
          </button>

          <button
            onClick={onBackToHome}
            className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors pt-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>
        </div>

      </div>
    </div>
  );
};
