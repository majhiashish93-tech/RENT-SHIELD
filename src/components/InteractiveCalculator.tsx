import React, { useState } from 'react';
import { 
  Calculator, 
  Check, 
  Sparkles, 
  Share2 
} from 'lucide-react';

export const InteractiveCalculator: React.FC = () => {
  const [rent, setRent] = useState<number>(24000);
  const [tenants, setTenants] = useState<number>(3);
  const [electric, setElectric] = useState<number>(2200);
  const [water, setWater] = useState<number>(500);
  const [wifi, setWifi] = useState<number>(999);
  const [copied, setCopied] = useState<boolean>(false);

  const totalUtilities = electric + water + wifi;
  const totalMonthly = rent + totalUtilities;
  const perTenantRent = Math.round((rent / tenants) * 100) / 100;
  const perTenantUtilities = Math.round((totalUtilities / tenants) * 100) / 100;
  const perTenantTotal = Math.round((totalMonthly / tenants) * 100) / 100;

  const handleShare = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section className="py-16 sm:py-20 bg-white dark:bg-navy-950 border-b border-slate-100 dark:border-navy-900 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-navy-850 rounded-3xl text-white p-6 sm:p-10 lg:p-12 shadow-card relative overflow-hidden">
          
          {/* Decorative Teal Glow */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/10 blur-3xl pointer-events-none rounded-full" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-teal-600/10 blur-3xl pointer-events-none rounded-full" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left: Explainer and Inputs */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-teal-500/20 text-teal-300 text-xs font-bold uppercase tracking-wider mb-3">
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Interactive Utility &amp; Rent Splitter</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Calculate Your Transparent Fair Share
                </h3>
                <p className="mt-2 text-sm sm:text-base text-slate-300 font-normal">
                  Eliminate guesswork and awkward end-of-month messages. See how RentShield automatically divides apartment costs between flatmates in Indian Rupees (₹).
                </p>
              </div>

              {/* Sliders and Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Rent Input */}
                <div className="bg-navy-900/90 border border-slate-800 rounded-xl p-3.5">
                  <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1.5">
                    <span>Base Rent / Month</span>
                    <span className="font-mono text-teal-300 font-bold">₹{rent.toLocaleString('en-IN')}</span>
                  </div>
                  <input
                    type="range"
                    min="5000"
                    max="100000"
                    step="1000"
                    value={rent}
                    onChange={(e) => setRent(Number(e.target.value))}
                    className="w-full accent-teal-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                    <span>₹5,000</span>
                    <span>₹1,00,000</span>
                  </div>
                </div>

                {/* Number of Tenants */}
                <div className="bg-navy-900/90 border border-slate-800 rounded-xl p-3.5">
                  <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1.5">
                    <span>Number of Occupants</span>
                    <span className="font-mono text-teal-300 font-bold">{tenants} Flatmates</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="6"
                    step="1"
                    value={tenants}
                    onChange={(e) => setTenants(Number(e.target.value))}
                    className="w-full accent-teal-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                    <span>1 (Solo)</span>
                    <span>6 (Shared Flat)</span>
                  </div>
                </div>

                {/* Electric & Gas */}
                <div className="bg-navy-900/90 border border-slate-800 rounded-xl p-3.5">
                  <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1.5">
                    <span>Electricity / Power Bill</span>
                    <span className="font-mono text-teal-300 font-bold">₹{electric.toLocaleString('en-IN')}</span>
                  </div>
                  <input
                    type="range"
                    min="300"
                    max="10000"
                    step="100"
                    value={electric}
                    onChange={(e) => setElectric(Number(e.target.value))}
                    className="w-full accent-teal-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                    <span>₹300</span>
                    <span>₹10,000</span>
                  </div>
                </div>

                {/* Water & Wi-Fi */}
                <div className="bg-navy-900/90 border border-slate-800 rounded-xl p-3.5">
                  <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1.5">
                    <span>Water (₹{water}) + Wi-Fi (₹{wifi})</span>
                    <span className="font-mono text-teal-300 font-bold">₹{(water + wifi).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <input
                      type="number"
                      aria-label="Water bill"
                      value={water}
                      onChange={(e) => setWater(Math.max(0, Number(e.target.value)))}
                      className="bg-navy-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                    />
                    <input
                      type="number"
                      aria-label="Wi-Fi bill"
                      value={wifi}
                      onChange={(e) => setWifi(Math.max(0, Number(e.target.value)))}
                      className="bg-navy-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                    />
                  </div>
                </div>

              </div>
            </div>

            {/* Right: Calculated Result Card */}
            <div className="lg:col-span-5 bg-navy-950/90 border border-teal-500/30 rounded-2xl p-6 sm:p-7 shadow-elevated">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Monthly Per-Flatmate Total
                </span>
                <span className="text-[11px] font-mono text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded">
                  Equal Allocation
                </span>
              </div>

              <div className="mb-6">
                <div className="text-3xl sm:text-4xl font-extrabold text-white font-mono tracking-tight">
                  ₹{perTenantTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  <span className="text-xs font-normal text-slate-400 ml-1">/ person / month</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Includes ₹{perTenantRent.toLocaleString('en-IN')} rent + ₹{perTenantUtilities.toLocaleString('en-IN')} utilities for {tenants} flatmate{tenants > 1 ? 's' : ''}.
                </p>
              </div>

              {/* Itemized Line Items */}
              <div className="space-y-2 text-xs border-y border-slate-800 py-3 mb-5">
                <div className="flex justify-between text-slate-300">
                  <span>Room Base Rent:</span>
                  <span className="font-mono font-semibold text-white">₹{perTenantRent.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Electricity Share:</span>
                  <span className="font-mono font-semibold text-white">₹{(electric / tenants).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Water &amp; Waste Share:</span>
                  <span className="font-mono font-semibold text-white">₹{(water / tenants).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Broadband Wi-Fi:</span>
                  <span className="font-mono font-semibold text-white">₹{(wifi / tenants).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>

              {/* Share Split Action */}
              <button
                onClick={handleShare}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-teal-500 hover:bg-teal-400 text-navy-950 font-bold text-xs sm:text-sm rounded-xl transition-all shadow-sm"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-navy-950" />
                    <span>Split Calculation Copied to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4 text-navy-950" />
                    <span>Copy Split Summary For Flatmates</span>
                  </>
                )}
              </button>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
