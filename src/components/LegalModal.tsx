import React, { useEffect } from 'react';
import { X, ShieldCheck } from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  type: 'privacy' | 'terms' | 'security';
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  type,
  onClose
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getContent = () => {
    switch (type) {
      case 'privacy':
        return {
          title: 'Privacy Policy',
          subtitle: 'How RentShield safeguards personal tenancy data and document uploads.',
          sections: [
            {
              heading: '1. Information We Collect',
              text: 'We collect information provided directly by tenants and landlords during onboarding, including contact details (name, email, phone), lease terms, utility billing receipts, and repair ticket descriptions and uploaded media.'
            },
            {
              heading: '2. Document Encryption & Storage',
              text: 'All documents, photographs, and identity verification materials uploaded to RentShield are encrypted in transit via TLS 1.3 and stored using AES-256 cloud encryption. Documents are only accessible to designated parties within that specific property tenancy.'
            },
            {
              heading: '3. Zero Data Monetization',
              text: 'We do not sell, rent, or commercialize your personal data, rental habits, or utility consumption records to third-party advertising brokers or data vendors.'
            },
            {
              heading: '4. Data Portability & Deletion',
              text: 'Tenants and landlords may export their complete history in standard PDF or CSV format at any time. Upon contract closure and expiration of required tax-retention periods, users may request full account and media deletion.'
            }
          ]
        };
      case 'terms':
        return {
          title: 'Terms of Service',
          subtitle: 'Conditions governing the use of RentShield record-keeping and workflow tools.',
          sections: [
            {
              heading: '1. Software & Record-Keeping Service',
              text: 'RentShield operates solely as a digital platform for organizing rental records, managing maintenance tickets, and calculating utility splits between users. RentShield does not act as a landlord, tenant, leasing agency, legal counsel, or financial escrow bank.'
            },
            {
              heading: '2. Accuracy of Uploaded Information',
              text: 'Users are responsible for ensuring the accuracy and authenticity of all uploaded lease agreements, meter readings, utility receipts, and move-in inspection photographs. RentShield records reflect data provided by users.'
            },
            {
              heading: '3. Non-Legal Nature of Platform Records',
              text: 'While RentShield provides time-stamped digital logs, our platform does not replace legal advice or state-mandated court procedures. Any disputes arising between landlords and tenants remain subject to local tenancy legislation and applicable court or mediation processes.'
            },
            {
              heading: '4. Mutual Conduct & Fair Use',
              text: 'Users agree to utilize communication channels and ticketing workflows in a respectful and lawful manner, refraining from submitting fraudulent claims, unauthorized photographs, or abusive messages.'
            }
          ]
        };
      case 'security':
        return {
          title: 'Security & Transparency Principles',
          subtitle: 'Technical safeguards and our commitment to clear, factual documentation.',
          sections: [
            {
              heading: '1. Tamper-Evident Ledger Integrity',
              text: 'When a rent receipt or inspection report is signed by both tenant and landlord, the record receives an immutable cryptographic hash. Neither party can alter amounts or dates retroactively without generating a new recorded amendment.'
            },
            {
              heading: '2. Mutual Visibility by Design',
              text: 'We enforce identical view permissions for financial records: what the tenant sees regarding utility bills, base rent, and deposit records matches exactly what the landlord sees.'
            },
            {
              heading: '3. Transparent Limits',
              text: 'RentShield does not hold tenancy deposits in an offshore escrow or guarantee dispute outcomes. Instead, we provide the documented photographic and receipt evidence required so that move-out deductions and rent settlements are grounded in indisputable facts.'
            },
            {
              heading: '4. Operational Redundancy',
              text: 'All platform databases undergo daily geo-replicated backups with 99.98% historical system uptime and multi-factor authentication support for user accounts.'
            }
          ]
        };
    }
  };

  const content = getContent();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
      <div 
        className="relative w-full max-w-2xl bg-white dark:bg-navy-900 rounded-2xl shadow-elevated border border-slate-200 dark:border-navy-800 overflow-hidden max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-navy-900 text-white p-5 flex items-center justify-between border-b border-navy-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {content.title}
              </h3>
              <p className="text-[11px] text-slate-300">
                {content.subtitle}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {content.sections.map((sec, idx) => (
            <div key={idx} className="border-b border-slate-100 dark:border-navy-800 pb-4 last:border-b-0 last:pb-0">
              <h4 className="text-sm font-bold text-navy-950 dark:text-white mb-1.5">
                {sec.heading}
              </h4>
              <p>{sec.text}</p>
            </div>
          ))}

          <div className="p-3.5 bg-slate-50 dark:bg-navy-850 border border-slate-200 dark:border-navy-800 rounded-xl text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>Last revised: October 2026 &bull; RentShield Compliance Team</span>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-white dark:bg-navy-900 p-4 border-t border-slate-200 dark:border-navy-800 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 text-white text-xs font-bold rounded-xl transition-colors"
          >
            I Understand
          </button>
        </div>
      </div>
    </div>
  );
};
