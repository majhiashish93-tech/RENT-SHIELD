import React, { useState } from 'react';
import { 
  ArrowRight, 
  ShieldCheck, 
  CheckCircle2, 
  FileCheck2, 
  Receipt, 
  Wrench, 
  Sparkles,
  Eye,
  AlertCircle
} from 'lucide-react';

interface HeroProps {
  onGetStarted: () => void;
  onExploreFeatures: () => void;
  onOpenDashboard: () => void;
}

export const Hero: React.FC<HeroProps> = ({ 
  onGetStarted, 
  onExploreFeatures,
  onOpenDashboard 
}) => {
  const [activePerspective, setActivePerspective] = useState<'tenant' | 'landlord'>('tenant');

  return (
    <section id="home" className="relative pt-28 pb-16 sm:pt-36 sm:pb-24 overflow-hidden bg-gradient-to-b from-slate-50/80 via-white to-slate-50/40 dark:from-navy-950 dark:via-navy-900 dark:to-navy-950 transition-colors">
      
      {/* Background Decorative Pattern & Glow */}
      <div className="absolute inset-0 bg-dot-pattern opacity-40 dark:opacity-20 pointer-events-none" />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] sm:w-[900px] h-[350px] sm:h-[450px] bg-teal-200/20 dark:bg-teal-500/10 blur-[120px] rounded-full pointer-events-none -z-10" />
      <div className="absolute top-1/3 right-10 w-72 h-72 bg-navy-200/20 dark:bg-navy-700/20 blur-[90px] rounded-full pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Top Trust Pill */}
        <div className="flex justify-center mb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800 text-xs font-semibold text-slate-700 dark:text-slate-300 shadow-xs hover:border-teal-300 dark:hover:border-teal-700 transition-colors">
            <span className="flex h-2 w-2 rounded-full bg-teal-500 animate-pulse" />
            <span className="text-navy-900 dark:text-white font-bold">New in RentShield 2.0</span>
            <span className="text-slate-300 dark:text-navy-700">|</span>
            <span className="text-slate-600 dark:text-slate-400">Dual-Stamped Receipts &amp; Photo Inspection Vault</span>
            <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 ml-0.5" />
          </div>
        </div>

        {/* Hero Headline */}
        <div className="text-center max-w-4xl mx-auto mb-8">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-navy-950 dark:text-white tracking-tight leading-[1.12]">
            Your Rental Life, <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-navy-900 via-navy-800 to-teal-700 dark:from-white dark:via-teal-200 dark:to-teal-400">
              Organized and Protected.
            </span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto font-normal">
            RentShield gives tenants and landlords a centralized, dispute-free platform to manage rent payments, itemized utility bills, security deposits, and maintenance tickets with complete transparency.
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <button
              onClick={onGetStarted}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-base font-bold text-white bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 active:scale-[0.99] rounded-xl shadow-card hover:shadow-elevated transition-all group"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4 text-teal-400 dark:text-white group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={onExploreFeatures}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-navy-900 hover:bg-slate-50 dark:hover:bg-navy-850 border border-slate-200/90 dark:border-navy-800 active:scale-[0.99] rounded-xl shadow-xs transition-colors"
            >
              <span>Explore Features</span>
            </button>

            <button
              onClick={onOpenDashboard}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100/80 dark:hover:bg-teal-900/60 border border-teal-200/80 dark:border-teal-800 rounded-xl transition-colors"
            >
              <Eye className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>Interactive Live Demo</span>
            </button>
          </div>

          {/* Trust Guarantees Bar */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-y-2 gap-x-6 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>No credit card required to start</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>Free for individual tenants</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>Mutual verified audit trails</span>
            </div>
          </div>
        </div>

        {/* Hero Interactive Dashboard Preview Card */}
        <div className="mt-8 sm:mt-12 max-w-5xl mx-auto">
          <div className="relative rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 shadow-elevated p-2 sm:p-4">
            
            {/* Top Toolbar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-navy-800 gap-3 px-2">
              <div className="flex items-center gap-2.5">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-slate-300 dark:bg-navy-700" />
                  <div className="w-3 h-3 rounded-full bg-slate-200 dark:bg-navy-700" />
                  <div className="w-3 h-3 rounded-full bg-slate-200 dark:bg-navy-700" />
                </div>
                <div className="h-4 w-px bg-slate-200 dark:bg-navy-800 mx-1" />
                <span className="text-xs font-semibold text-navy-950 dark:text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  RentShield Protected Hub
                </span>
                <span className="hidden md:inline-flex text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-navy-800 px-2 py-0.5 rounded-md font-medium">
                  Apt 4B &bull; Oakwood Manor
                </span>
              </div>

              {/* Perspective Selector */}
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-navy-950 p-1 rounded-xl self-stretch sm:self-auto justify-center">
                <button
                  onClick={() => setActivePerspective('tenant')}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
                    activePerspective === 'tenant'
                      ? 'bg-white dark:bg-navy-800 text-navy-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Tenant Perspective
                </button>
                <button
                  onClick={() => setActivePerspective('landlord')}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
                    activePerspective === 'landlord'
                      ? 'bg-white dark:bg-navy-800 text-navy-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Landlord Perspective
                </button>
              </div>
            </div>

            {/* Preview Banner Notice */}
            <div className="bg-teal-50/70 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-900/60 rounded-lg px-3 py-1.5 mb-4 flex items-center justify-between text-[11px] text-teal-800 dark:text-teal-300 font-medium">
              <div className="flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>Demonstration Preview with Sample Records &bull; October 2026</span>
              </div>
              <span className="hidden sm:inline text-teal-700 dark:text-teal-400 font-semibold">
                Status: Synchronized &amp; Verified
              </span>
            </div>

            {/* Dashboard Inner Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 p-1">
              
              {activePerspective === 'tenant' ? (
                <>
                  {/* Tenant Card 1: Personal Rent Status */}
                  <div className="bg-slate-50/70 dark:bg-navy-850/80 rounded-xl p-3.5 sm:p-4 border border-slate-200/70 dark:border-navy-800 hover:border-slate-300 dark:hover:border-navy-700 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        My Rent Status (Unit 4B)
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        Paid On Time
                      </span>
                    </div>
                    <div className="text-2xl font-bold text-navy-900 dark:text-white mb-1">₹22,500.00</div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                      Oct 03, 2026 &bull; UPI Transfer &bull; Ref #RSH-9421
                    </p>
                    <div className="pt-2 border-t border-slate-200/60 dark:border-navy-800 flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300 font-medium flex items-center gap-1">
                        <Receipt className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        Dual-signed Receipt
                      </span>
                      <span className="text-teal-700 dark:text-teal-400 font-semibold cursor-pointer hover:underline">
                        View My Slip
                      </span>
                    </div>
                  </div>

                  {/* Tenant Card 2: My Utility Share */}
                  <div className="bg-slate-50/70 dark:bg-navy-850/80 rounded-xl p-3.5 sm:p-4 border border-slate-200/70 dark:border-navy-800 hover:border-slate-300 dark:hover:border-navy-700 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        My Utility Share (Oct)
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200/60 dark:border-teal-800">
                        Settled
                      </span>
                    </div>
                    <div className="text-2xl font-bold text-navy-900 dark:text-white mb-1">₹1,850.00</div>
                    <div className="space-y-1 mb-2">
                      <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                        <span>Electricity (Sub-meter 50% split)</span>
                        <span className="font-semibold text-slate-800 dark:text-white">₹1,550.00</span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                        <span>Water &amp; Waste share</span>
                        <span className="font-semibold text-slate-800 dark:text-white">₹300.00</span>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-200/60 dark:border-navy-800 flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">Bill attached by landlord</span>
                      <span className="text-teal-700 dark:text-teal-400 font-semibold cursor-pointer hover:underline">
                        View Bill PDF
                      </span>
                    </div>
                  </div>

                  {/* Tenant Card 3: Security Deposit */}
                  <div className="bg-slate-50/70 dark:bg-navy-850/80 rounded-xl p-3.5 sm:p-4 border border-slate-200/70 dark:border-navy-800 hover:border-slate-300 dark:hover:border-navy-700 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        My Security Deposit
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200/60 dark:border-sky-800">
                        <ShieldCheck className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                        Safe in Escrow
                      </span>
                    </div>
                    <div className="text-2xl font-bold text-navy-900 dark:text-white mb-1">₹45,000.00</div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                      Move-in log: 24 signed photos attached
                    </p>
                    <div className="pt-2 border-t border-slate-200/60 dark:border-navy-800 flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300 font-medium flex items-center gap-1">
                        <FileCheck2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        Zero deductions claimed
                      </span>
                      <span className="text-teal-700 dark:text-teal-400 font-semibold cursor-pointer hover:underline">
                        Inspect Photos
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Landlord Card 1: Building Rent Collection */}
                  <div className="bg-slate-50/70 dark:bg-navy-850/80 rounded-xl p-3.5 sm:p-4 border border-slate-200/70 dark:border-navy-800 hover:border-slate-300 dark:hover:border-navy-700 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Total Rent Collected (Oct)
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        8/8 Units Paid
                      </span>
                    </div>
                    <div className="text-2xl font-bold text-navy-900 dark:text-white mb-1">₹1,80,000.00</div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                      100% on-time settlement &bull; Auto-receipts dispatched
                    </p>
                    <div className="pt-2 border-t border-slate-200/60 dark:border-navy-800 flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300 font-medium">
                        Next cycle: Nov 05
                      </span>
                      <span className="text-teal-700 dark:text-teal-400 font-semibold cursor-pointer hover:underline">
                        Building Ledger &rarr;
                      </span>
                    </div>
                  </div>

                  {/* Landlord Card 2: Occupancy & Units */}
                  <div className="bg-slate-50/70 dark:bg-navy-850/80 rounded-xl p-3.5 sm:p-4 border border-slate-200/70 dark:border-navy-800 hover:border-slate-300 dark:hover:border-navy-700 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Portfolio Occupancy
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200/60 dark:border-teal-800">
                        100% Full
                      </span>
                    </div>
                    <div className="text-2xl font-bold text-navy-900 dark:text-white mb-1">8 Active Units</div>
                    <div className="space-y-1 mb-2">
                      <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                        <span>Lease Expiring Soon:</span>
                        <span className="font-semibold text-amber-700 dark:text-amber-400">Unit 2B (in 45 days)</span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                        <span>Pending Tenant Renewals:</span>
                        <span className="font-semibold text-slate-800 dark:text-white">1 sent</span>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-200/60 dark:border-navy-800 flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">All KYC forms verified</span>
                      <span className="text-teal-700 dark:text-teal-400 font-semibold cursor-pointer hover:underline">
                        Manage Leases
                      </span>
                    </div>
                  </div>

                  {/* Landlord Card 3: Total Security Escrow */}
                  <div className="bg-slate-50/70 dark:bg-navy-850/80 rounded-xl p-3.5 sm:p-4 border border-slate-200/70 dark:border-navy-800 hover:border-slate-300 dark:hover:border-navy-700 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Total Deposits Held
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200/60 dark:border-sky-800">
                        <ShieldCheck className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                        8 Escrow Accounts
                      </span>
                    </div>
                    <div className="text-2xl font-bold text-navy-900 dark:text-white mb-1">₹3,60,000.00</div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                      Photographic condition baselines for all 8 units
                    </p>
                    <div className="pt-2 border-t border-slate-200/60 dark:border-navy-800 flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300 font-medium">
                        Zero deposit disputes
                      </span>
                      <span className="text-teal-700 dark:text-teal-400 font-semibold cursor-pointer hover:underline">
                        Escrow Ledger
                      </span>
                    </div>
                  </div>
                </>
              )}

            </div>

            {/* Bottom mini-bar with maintenance request */}
            <div className="mt-3 bg-white dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
                  <Wrench className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-navy-900 dark:text-white">
                      {activePerspective === 'tenant' 
                        ? 'My Active Repair Ticket #8042' 
                        : 'Landlord Dispatch: Ticket #8042 (Unit 4B)'}
                    </span>
                    <span className="text-[10px] font-semibold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 px-1.5 py-0.2 rounded">
                      In Progress
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activePerspective === 'tenant'
                      ? 'Under-sink kitchen drain slow drainage &bull; Plumber scheduled for Oct 15, 10:00 AM'
                      : 'Ramesh Plumbing Services dispatched &bull; Quote ₹850 approved &bull; Visiting Oct 15'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {activePerspective === 'tenant' ? 'Tenant view mode' : 'Landlord manager mode'}
                </span>
                <button 
                  onClick={onOpenDashboard}
                  className="px-3 py-1.5 bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                >
                  <span>Explore Full Dashboard</span>
                  <ArrowRight className="w-3 h-3 text-teal-400 dark:text-white" />
                </button>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};
