import React, { useState } from 'react';
import { 
  Home, 
  Receipt, 
  Clock, 
  ShieldCheck, 
  Building2, 
  CheckCircle, 
  Wrench, 
  Smile, 
  ArrowRight,
  UserCheck,
  KeyRound
} from 'lucide-react';
import { TENANT_WORKFLOW, LANDLORD_WORKFLOW } from '../data/mockData';
import type { WorkflowStep } from '../types';

export const HowItWorks: React.FC = () => {
  const [activeRole, setActiveRole] = useState<'tenant' | 'landlord'>('tenant');
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);

  const steps: WorkflowStep[] = activeRole === 'tenant' ? TENANT_WORKFLOW : LANDLORD_WORKFLOW;

  const getStepIcon = (iconName: string) => {
    switch (iconName) {
      case 'Home': return <Home className="w-5 h-5" />;
      case 'Receipt': return <Receipt className="w-5 h-5" />;
      case 'Clock': return <Clock className="w-5 h-5" />;
      case 'ShieldCheck': return <ShieldCheck className="w-5 h-5" />;
      case 'Building2': return <Building2 className="w-5 h-5" />;
      case 'CheckCircle': return <CheckCircle className="w-5 h-5" />;
      case 'Tool': return <Wrench className="w-5 h-5" />;
      case 'Smile': return <Smile className="w-5 h-5" />;
      default: return <CheckCircle className="w-5 h-5" />;
    }
  };

  return (
    <section id="how-it-works" className="py-20 sm:py-28 bg-white dark:bg-navy-900 border-b border-slate-100 dark:border-navy-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wider mb-3">
            <span>Simple 4-Step Onboarding</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-950 dark:text-white tracking-tight">
            How RentShield Works For Both Parties.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
            A balanced rental relationship requires equal visibility. See how streamlined the experience is whether you are residing or managing.
          </p>
        </div>

        {/* Role Selector Switcher */}
        <div className="flex justify-center mb-14">
          <div className="inline-flex p-1.5 rounded-2xl bg-slate-100 dark:bg-navy-950 border border-slate-200/80 dark:border-navy-800 shadow-xs">
            <button
              onClick={() => {
                setActiveRole('tenant');
                setActiveStepIndex(0);
              }}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
                activeRole === 'tenant'
                  ? 'bg-navy-900 dark:bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white'
              }`}
            >
              <UserCheck className="w-4 h-4 text-teal-400" />
              <span>For Tenants</span>
            </button>
            <button
              onClick={() => {
                setActiveRole('landlord');
                setActiveStepIndex(0);
              }}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
                activeRole === 'landlord'
                  ? 'bg-navy-900 dark:bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white'
              }`}
            >
              <KeyRound className="w-4 h-4 text-teal-400" />
              <span>For Landlords &amp; Owners</span>
            </button>
          </div>
        </div>

        {/* 4 Steps Horizontal / Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative">
          
          {steps.map((step, idx) => {
            const isSelected = activeStepIndex === idx;
            return (
              <div
                key={step.stepNumber}
                onClick={() => setActiveStepIndex(idx)}
                className={`group rounded-2xl p-6 border transition-all duration-300 cursor-pointer flex flex-col justify-between relative ${
                  isSelected
                    ? 'bg-slate-50/80 dark:bg-navy-850/80 border-navy-900 dark:border-teal-400 shadow-card'
                    : 'bg-white dark:bg-navy-900 border-slate-200/80 dark:border-navy-800 hover:border-slate-300 dark:hover:border-navy-700 hover:shadow-subtle'
                }`}
              >
                <div>
                  {/* Step Header */}
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-2xl font-black font-mono text-slate-300 dark:text-navy-700 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                      {step.stepNumber}
                    </span>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                      isSelected 
                        ? 'bg-navy-900 dark:bg-teal-600 text-teal-400 dark:text-white' 
                        : 'bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300 group-hover:bg-teal-50 dark:group-hover:bg-teal-950/60 group-hover:text-teal-700 dark:group-hover:text-teal-300'
                    }`}>
                      {getStepIcon(step.icon)}
                    </div>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-base font-bold text-navy-950 dark:text-white mb-2">
                    {step.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4 font-normal">
                    {step.description}
                  </p>
                </div>

                {/* Sub Detail Pill */}
                <div className="pt-3 border-t border-slate-100 dark:border-navy-800 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  <span className="text-teal-700 dark:text-teal-400 font-semibold block mb-0.5">Key Advantage:</span>
                  {step.detail}
                </div>
              </div>
            );
          })}
        </div>

        {/* Step Deep Dive Callout */}
        <div className="mt-10 p-6 bg-slate-50 dark:bg-navy-850/90 rounded-2xl border border-slate-200/90 dark:border-navy-800 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-teal-500 text-white font-bold flex items-center justify-center text-xs shrink-0">
              {steps[activeStepIndex].stepNumber}
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                Step Spotlight: {steps[activeStepIndex].title}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {steps[activeStepIndex].detail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-navy-900 dark:text-white shrink-0">
            <span>Explore Next Step ({activeStepIndex < 3 ? `0${activeStepIndex + 2}` : '01'})</span>
            <button
              onClick={() => setActiveStepIndex((prev) => (prev + 1) % steps.length)}
              className="p-1.5 rounded-lg bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700 hover:bg-slate-100 dark:hover:bg-navy-700 text-slate-700 dark:text-slate-200"
              aria-label="Next step"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>
    </section>
  );
};
