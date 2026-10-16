import React, { useState } from 'react';
import { 
  CreditCard, 
  Zap, 
  ShieldCheck, 
  Wrench, 
  FileText, 
  BellRing, 
  Check, 
  ArrowUpRight,
  Sparkles
} from 'lucide-react';
import { CORE_FEATURES } from '../data/mockData';
import type { FeatureItem } from '../types';

interface FeaturesProps {
  onSelectFeature?: (feature: FeatureItem) => void;
}

export const Features: React.FC<FeaturesProps> = ({ onSelectFeature }) => {
  const [selectedFeature, setSelectedFeature] = useState<string>(CORE_FEATURES[0].id);

  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case 'CreditCard': return <CreditCard className="w-6 h-6" />;
      case 'Zap': return <Zap className="w-6 h-6" />;
      case 'ShieldCheck': return <ShieldCheck className="w-6 h-6" />;
      case 'Wrench': return <Wrench className="w-6 h-6" />;
      case 'FileText': return <FileText className="w-6 h-6" />;
      case 'BellRing': return <BellRing className="w-6 h-6" />;
      default: return <Sparkles className="w-6 h-6" />;
    }
  };

  return (
    <section id="features" className="py-20 sm:py-28 bg-slate-50/70 dark:bg-navy-950/80 relative transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wider mb-3">
            <span>Unified Platform Modules</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-950 dark:text-white tracking-tight">
            Everything Required For Seamless Tenancies.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
            No more fragmented apps for rent transfers, utility splits, and repair texts. RentShield gathers every aspect of your lease into six dedicated modules.
          </p>
        </div>

        {/* 6 Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {CORE_FEATURES.map((feature) => {
            const isSelected = selectedFeature === feature.id;
            return (
              <div
                key={feature.id}
                onClick={() => {
                  setSelectedFeature(feature.id);
                  if (onSelectFeature) onSelectFeature(feature);
                }}
                className={`group bg-white dark:bg-navy-900 rounded-2xl p-6 sm:p-7 border transition-all duration-300 flex flex-col justify-between cursor-pointer ${
                  isSelected 
                    ? 'border-teal-500/80 dark:border-teal-400 shadow-card ring-1 ring-teal-500/20' 
                    : 'border-slate-200/80 dark:border-navy-800 hover:border-slate-300 dark:hover:border-navy-700 hover:shadow-card'
                }`}
              >
                <div>
                  {/* Card Header: Icon & Badge */}
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-xl bg-navy-900 dark:bg-navy-800 text-teal-400 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform duration-200">
                      {renderIcon(feature.iconName)}
                    </div>
                    {feature.badge && (
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-navy-700">
                        {feature.badge}
                      </span>
                    )}
                  </div>

                  {/* Title & Tagline */}
                  <h3 className="text-lg font-bold text-navy-950 dark:text-white mb-1.5 flex items-center justify-between">
                    <span>{feature.title}</span>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </h3>
                  <p className="text-xs font-semibold text-teal-700 dark:text-teal-400 mb-3">
                    {feature.tagline}
                  </p>

                  {/* Description */}
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6 font-normal">
                    {feature.description}
                  </p>

                  {/* Highlights List */}
                  <div className="space-y-2 mb-6">
                    {feature.highlights.map((h, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                        <div className="w-4 h-4 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-2.5 h-2.5" />
                        </div>
                        <span className="font-medium">{h}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Card Footer Metric */}
                <div className="pt-4 border-t border-slate-100 dark:border-navy-800 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-medium">Platform Benchmark:</span>
                  <span className="text-xs font-bold text-navy-900 dark:text-teal-300 font-mono bg-slate-50 dark:bg-navy-950 px-2 py-0.5 rounded border border-slate-200 dark:border-navy-800">
                    {feature.sampleMetric}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Feature Banner */}
        <div className="mt-12 bg-navy-900 dark:bg-navy-900/90 rounded-2xl p-6 sm:p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-card border border-transparent dark:border-navy-800">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base sm:text-lg font-bold text-white">
                Need a custom rental workflow or multi-property dashboard?
              </h4>
              <p className="text-xs sm:text-sm text-slate-300 font-normal mt-0.5">
                RentShield supports individual flat-shares, private landlords, and multi-tenant residential buildings.
              </p>
            </div>
          </div>
          <a
            href="#how-it-works"
            className="shrink-0 px-5 py-2.5 bg-teal-500 hover:bg-teal-400 text-navy-950 font-bold text-xs sm:text-sm rounded-xl transition-colors shadow-xs"
          >
            See Workflows in Action &rarr;
          </a>
        </div>

      </div>
    </section>
  );
};
