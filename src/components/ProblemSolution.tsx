import React, { useState } from 'react';
import { 
  ReceiptText, 
  Zap, 
  ShieldAlert, 
  Wrench, 
  CheckCircle2, 
  XCircle, 
  ArrowRight,
  Sparkles,
  AlertTriangle
} from 'lucide-react';
import { PROBLEM_SOLUTIONS } from '../data/mockData';

export const ProblemSolution: React.FC = () => {
  const [activeTab, setActiveTab] = useState<number>(0);

  const getIcon = (name: string) => {
    switch (name) {
      case 'ReceiptText': return <ReceiptText className="w-5 h-5" />;
      case 'Zap': return <Zap className="w-5 h-5" />;
      case 'ShieldAlert': return <ShieldAlert className="w-5 h-5" />;
      case 'Wrench': return <Wrench className="w-5 h-5" />;
      default: return <Sparkles className="w-5 h-5" />;
    }
  };

  return (
    <section id="problem-solution" className="py-20 sm:py-28 bg-white dark:bg-navy-950 border-y border-slate-100 dark:border-navy-900 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wider mb-3">
            <span>Root Causes &amp; Modern Fixes</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-950 dark:text-white tracking-tight">
            Rentals Break Down When Records Are Scattered.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
            Whether you are renting your first apartment or leasing ten units, unrecorded payments and informal chat messages inevitably lead to misunderstandings. Here is how RentShield replaces friction with structure.
          </p>
        </div>

        {/* Tab Buttons for Problem Categories */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {PROBLEM_SOLUTIONS.map((item, index) => (
            <button
              key={index}
              onClick={() => setActiveTab(index)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeTab === index
                  ? 'bg-navy-900 dark:bg-teal-600 text-white shadow-md'
                  : 'bg-slate-50 dark:bg-navy-900 text-slate-600 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-850 border border-slate-200/60 dark:border-navy-800'
              }`}
            >
              <span className={activeTab === index ? 'text-teal-400' : 'text-slate-400'}>
                {getIcon(item.icon)}
              </span>
              <span>{item.solution.title.split('&')[0]}</span>
            </button>
          ))}
        </div>

        {/* Active Highlight Card: Problem vs Solution */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-stretch mb-16">
          
          {/* Problem Side - The Common Friction */}
          <div className="bg-rose-50/50 dark:bg-navy-900/90 rounded-2xl border border-rose-200/70 dark:border-rose-900/50 p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden shadow-xs dark:shadow-card">
            <div className="absolute top-0 right-0 w-32 h-32 bg-rose-200/20 dark:bg-rose-600/10 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10">
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400 text-xs font-bold uppercase tracking-wider mb-4">
                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <span>The Common Friction</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-3">
                {PROBLEM_SOLUTIONS[activeTab].problem.title}
              </h3>
              <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed mb-6 font-normal">
                {PROBLEM_SOLUTIONS[activeTab].problem.description}
              </p>
            </div>

            <div className="relative z-10 pt-4 border-t border-rose-200/60 dark:border-rose-900/40 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950/80 border border-transparent dark:border-rose-800/60 flex items-center justify-center text-rose-700 dark:text-rose-400 shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-rose-800 dark:text-rose-400 uppercase tracking-wide block">
                  Industry Friction Stat
                </span>
                <span className="text-xs font-semibold text-rose-900 dark:text-rose-200">
                  {PROBLEM_SOLUTIONS[activeTab].problem.painPoint}
                </span>
              </div>
            </div>
          </div>

          {/* Solution Side */}
          <div className="bg-navy-900 rounded-2xl border border-navy-800 p-6 sm:p-8 flex flex-col justify-between text-white relative shadow-card overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10">
              <div className="flex items-center gap-2 text-teal-400 text-xs font-bold uppercase tracking-wider mb-4">
                <CheckCircle2 className="w-4 h-4 text-teal-400" />
                <span>The RentShield Standard</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-white mb-3">
                {PROBLEM_SOLUTIONS[activeTab].solution.title}
              </h3>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-6 font-normal">
                {PROBLEM_SOLUTIONS[activeTab].solution.description}
              </p>
            </div>

            <div className="relative z-10 pt-4 border-t border-navy-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-teal-400" />
                <span className="text-xs font-semibold text-teal-300">
                  {PROBLEM_SOLUTIONS[activeTab].solution.benefit}
                </span>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                Verified Ledger
              </span>
            </div>
          </div>

        </div>

        {/* 4-Grid Breakdown of all Problem & Solutions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {PROBLEM_SOLUTIONS.map((item, idx) => (
            <div 
              key={idx}
              onClick={() => setActiveTab(idx)}
              className={`p-5 rounded-xl border transition-all cursor-pointer text-left ${
                activeTab === idx 
                  ? 'bg-slate-50/90 dark:bg-navy-900 border-navy-900 dark:border-teal-500 shadow-sm' 
                  : 'bg-white dark:bg-navy-900/60 border-slate-200/80 dark:border-navy-800 hover:border-slate-300 dark:hover:border-navy-700 hover:shadow-subtle'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-400 flex items-center justify-center font-bold">
                  {getIcon(item.icon)}
                </div>
                <span className="text-[11px] font-mono text-slate-400 font-semibold">
                  0{idx + 1}
                </span>
              </div>
              <h4 className="text-sm font-bold text-navy-950 dark:text-white mb-1.5">
                {item.solution.title}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                {item.solution.description}
              </p>
              <div className="mt-3 flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                <span>View Details</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
