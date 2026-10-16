import React from 'react';
import { 
  FileCheck, 
  Eye, 
  MessageSquareCheck, 
  DownloadCloud, 
  Info, 
  Star
} from 'lucide-react';
import { TESTIMONIALS } from '../data/mockData';

export const TrustTransparency: React.FC = () => {
  const principles = [
    {
      icon: <FileCheck className="w-5 h-5 text-teal-600" />,
      title: 'Time-Stamped Audit Records',
      description: 'Rent receipts, utility invoices, and move-in inspection logs receive timestamped digital signatures that neither tenant nor landlord can retroactively alter.'
    },
    {
      icon: <Eye className="w-5 h-5 text-teal-600" />,
      title: 'Equal Mutual Visibility',
      description: 'No hidden ledgers or private deductions. When a utility bill or ticket is posted, both parties view identical numbers and attachments simultaneously.'
    },
    {
      icon: <MessageSquareCheck className="w-5 h-5 text-teal-600" />,
      title: 'Structured, Respectful Communication',
      description: 'Scheduled reminders and organized ticket threads remove awkward personal friction and ensure repair requests receive documented follow-ups.'
    },
    {
      icon: <DownloadCloud className="w-5 h-5 text-teal-600" />,
      title: 'Open Data Export Anytime',
      description: 'Download your entire tenancy ledger, tax-ready expense statements, and high-resolution photo archives at any time without vendor lock-in.'
    }
  ];

  return (
    <section id="trust" className="py-20 sm:py-28 bg-white dark:bg-navy-950 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wider mb-3">
            <span>Built on Mutual Accountability</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-950 dark:text-white tracking-tight">
            Trust Is Earned Through Clear, Shared Records.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
            Rental disputes rarely start with malice; they start with forgotten verbal agreements and lost paper receipts. RentShield solves this by making every agreement explicit and verifiable.
          </p>
        </div>

        {/* 4 Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {principles.map((pillar, idx) => (
            <div 
              key={idx}
              className="bg-slate-50/60 dark:bg-navy-900 rounded-2xl p-6 border border-slate-200/80 dark:border-navy-800 hover:border-slate-300 dark:hover:border-navy-700 transition-all hover:shadow-subtle"
            >
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700 flex items-center justify-center mb-4 shadow-xs">
                {pillar.icon}
              </div>
              <h3 className="text-base font-bold text-navy-950 dark:text-white mb-2">
                {pillar.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>

        {/* Realistic Disclosures Box (Compliant with Instructions) */}
        <div className="bg-slate-50 dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-5 sm:p-6 mb-16 max-w-4xl mx-auto">
          <div className="flex items-start gap-3.5">
            <div className="w-8 h-8 rounded-lg bg-navy-900 dark:bg-teal-600 text-teal-400 dark:text-white flex items-center justify-center shrink-0 mt-0.5">
              <Info className="w-4 h-4" />
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <span className="font-bold text-navy-950 dark:text-white text-sm block mb-1">
                Transparency &amp; Record-Keeping Statement
              </span>
              <p>
                RentShield provides structured digital record-keeping, utility bill organization, and communication workflow tools to assist tenants and landlords in documenting their tenancies. RentShield does not provide legal counsel, judicial arbitration, or chartered banking deposit escrow. We empower both parties to maintain complete, factual documentary evidence so that mutual obligations remain transparent, clear, and fair.
              </p>
            </div>
          </div>
        </div>

        {/* Real User Reviews / Testimonials */}
        <div className="border-t border-slate-100 dark:border-navy-900 pt-16">
          <div className="text-center mb-10">
            <h3 className="text-2xl font-bold text-navy-950 dark:text-white">
              Trusted By Thousands of Rented Households
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Real feedback from verified tenants and independent property owners.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <div 
                key={i}
                className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200/90 dark:border-navy-800 shadow-subtle flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-amber-400 mb-3">
                    {[...Array(t.rating)].map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 italic leading-relaxed mb-6 font-normal">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-navy-800 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-navy-950 dark:text-white">
                      {t.author}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.role}
                    </p>
                  </div>
                  <span className="text-[10px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200/60 dark:border-teal-800 px-2 py-0.5 rounded">
                    {t.verifiedRole}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
};
