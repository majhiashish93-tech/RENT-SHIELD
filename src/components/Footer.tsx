import React from 'react';
import { 
  ShieldCheck, 
  Mail, 
  MapPin, 
  Clock
} from 'lucide-react';

interface FooterProps {
  onOpenLegal: (type: 'privacy' | 'terms' | 'security') => void;
  onOpenLogin: (role?: 'tenant' | 'landlord') => void;
  onOpenSignup: (role?: 'tenant' | 'landlord') => void;
}

export const Footer: React.FC<FooterProps> = ({ 
  onOpenLegal, 
  onOpenLogin, 
  onOpenSignup 
}) => {
  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    const elem = document.querySelector(href);
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer className="bg-navy-950 text-slate-300 pt-16 pb-12 border-t border-navy-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Footer Top Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12 pb-12 border-b border-navy-900">
          
          {/* Col 1 & 2: Brand Information */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-navy-900 border border-slate-800 flex items-center justify-center text-teal-400">
                <ShieldCheck className="w-5 h-5 text-teal-400" />
              </div>
              <span className="font-extrabold text-xl text-white tracking-tight">
                Rent<span className="text-teal-400">Shield</span>
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm font-normal">
              Smart Rental Management &amp; Tenant Protection Platform. We centralize rent tracking, utility splitting, deposit archives, and maintenance complaints so tenants and landlords build fair, transparent relationships.
            </p>

            {/* Contact Placeholders */}
            <div className="space-y-2 pt-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-teal-400 shrink-0" />
                <span>support@rentshield.app</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-teal-400 shrink-0" />
                <span>Support Hours: Mon – Fri, 9:00 AM – 6:00 PM EST</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-400 shrink-0" />
                <span>1200 Delaware Ave, Suite 400, Wilmington, DE 19806</span>
              </div>
            </div>
          </div>

          {/* Col 3: Product Navigation */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Platform Features
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <a 
                  href="#features" 
                  onClick={(e) => scrollToSection(e, '#features')}
                  className="hover:text-teal-400 transition-colors"
                >
                  Dual Rent Ledgers
                </a>
              </li>
              <li>
                <a 
                  href="#features" 
                  onClick={(e) => scrollToSection(e, '#features')}
                  className="hover:text-teal-400 transition-colors"
                >
                  Utility Bill Splitting
                </a>
              </li>
              <li>
                <a 
                  href="#features" 
                  onClick={(e) => scrollToSection(e, '#features')}
                  className="hover:text-teal-400 transition-colors"
                >
                  Deposit Shield Vault
                </a>
              </li>
              <li>
                <a 
                  href="#features" 
                  onClick={(e) => scrollToSection(e, '#features')}
                  className="hover:text-teal-400 transition-colors"
                >
                  Maintenance Ticketing
                </a>
              </li>
              <li>
                <a 
                  href="#features" 
                  onClick={(e) => scrollToSection(e, '#features')}
                  className="hover:text-teal-400 transition-colors"
                >
                  Encrypted Documents
                </a>
              </li>
              <li>
                <a 
                  href="#dashboard-preview" 
                  onClick={(e) => scrollToSection(e, '#dashboard-preview')}
                  className="hover:text-teal-400 transition-colors text-teal-300 font-semibold"
                >
                  Interactive Dashboard Preview &rarr;
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Solutions & Roles */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Solutions
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <a 
                  href="#how-it-works" 
                  onClick={(e) => scrollToSection(e, '#how-it-works')}
                  className="hover:text-teal-400 transition-colors"
                >
                  For Private Tenants
                </a>
              </li>
              <li>
                <a 
                  href="#how-it-works" 
                  onClick={(e) => scrollToSection(e, '#how-it-works')}
                  className="hover:text-teal-400 transition-colors"
                >
                  For Roommates &amp; Co-Living
                </a>
              </li>
              <li>
                <a 
                  href="#how-it-works" 
                  onClick={(e) => scrollToSection(e, '#how-it-works')}
                  className="hover:text-teal-400 transition-colors"
                >
                  For Individual Landlords
                </a>
              </li>
              <li>
                <a 
                  href="#how-it-works" 
                  onClick={(e) => scrollToSection(e, '#how-it-works')}
                  className="hover:text-teal-400 transition-colors"
                >
                  For Property Managers
                </a>
              </li>
              <li>
                <button 
                  onClick={() => onOpenSignup('landlord')}
                  className="hover:text-teal-400 transition-colors text-left"
                >
                  Add Your Properties
                </button>
              </li>
            </ul>
          </div>

          {/* Col 5: Account & Legal */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Governance &amp; Portal
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <button
                  onClick={() => onOpenLogin('tenant')}
                  className="hover:text-teal-400 transition-colors"
                >
                  Account Login
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenSignup('tenant')}
                  className="hover:text-teal-400 transition-colors font-semibold text-teal-300"
                >
                  Create New Account
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenLegal('privacy')}
                  className="hover:text-teal-400 transition-colors text-left"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenLegal('terms')}
                  className="hover:text-teal-400 transition-colors text-left"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenLegal('security')}
                  className="hover:text-teal-400 transition-colors text-left"
                >
                  Security &amp; Records Policy
                </button>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Disclaimers & Copyright */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            &copy; 2026 RentShield Technologies Inc. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
            <span>Platform Status: Operational (99.98%)</span>
            <span>&bull;</span>
            <span>256-Bit TLS Document Encryption</span>
            <span>&bull;</span>
            <span>ISO/IEC Record Format</span>
          </div>
        </div>

      </div>
    </footer>
  );
};
