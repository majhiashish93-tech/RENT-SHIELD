import React, { useState } from 'react';
import { 
  ArrowRight, 
  ShieldCheck, 
  CheckCircle2, 
  UserCheck, 
  Building2,
  Mail
} from 'lucide-react';

interface CTASectionProps {
  onOpenSignup: (role?: 'tenant' | 'landlord') => void;
}

export const CTASection: React.FC<CTASectionProps> = ({ onOpenSignup }) => {
  const [emailInput, setEmailInput] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    setSubmitted(true);
    setTimeout(() => {
      onOpenSignup();
      setSubmitted(false);
      setEmailInput('');
    }, 800);
  };

  return (
    <section className="py-20 sm:py-28 bg-slate-50 dark:bg-navy-900 relative overflow-hidden transition-colors">
      
      {/* Decorative background blurs */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-teal-200/20 blur-[130px] rounded-full pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="bg-navy-950 rounded-3xl p-8 sm:p-12 lg:p-16 text-white text-center relative shadow-elevated border border-navy-800 overflow-hidden max-w-5xl mx-auto">
          
          <div className="absolute -top-24 -right-24 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-navy-800/40 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl mx-auto">
            
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/20 border border-teal-500/40 text-xs font-bold text-teal-300 uppercase tracking-wider mb-6">
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              <span>Get Started in Under 2 Minutes</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Bring Structure and Clarity to Every Month of Your Tenancy.
            </h2>

            <p className="mt-4 sm:mt-6 text-base sm:text-lg text-slate-300 leading-relaxed font-normal">
              Whether you are an individual renter wanting protected receipts, or an owner managing multiple properties, RentShield provides the transparent foundation you deserve.
            </p>

            {/* Quick Email Form */}
            <form onSubmit={handleSubmit} className="mt-8 sm:mt-10 max-w-md mx-auto flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Mail className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  placeholder="Enter your email address"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 bg-navy-900 border border-slate-700 rounded-xl text-white placeholder-slate-400 text-sm focus:outline-none focus:border-teal-400 focus:ring-1 focus:ring-teal-400 transition-colors"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-teal-500 hover:bg-teal-400 text-navy-950 font-bold text-sm rounded-xl transition-all shadow-md group shrink-0"
              >
                <span>{submitted ? 'Setting Up...' : 'Claim Your Portal'}</span>
                <ArrowRight className="w-4 h-4 text-navy-950 group-hover:translate-x-1 transition-transform" />
              </button>
            </form>

            {/* Role Options */}
            <div className="mt-8 pt-8 border-t border-navy-800/80 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => onOpenSignup('tenant')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-850 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
              >
                <UserCheck className="w-4 h-4 text-teal-400" />
                <span>Sign up as Tenant (Free)</span>
              </button>

              <button
                onClick={() => onOpenSignup('landlord')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-850 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
              >
                <Building2 className="w-4 h-4 text-teal-400" />
                <span>Sign up as Landlord / Property Owner</span>
              </button>
            </div>

            {/* Checklist */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-teal-400" />
                <span>No long-term contracts</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-teal-400" />
                <span>Easy tenant invitation link</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-teal-400" />
                <span>Instant PDF export</span>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
