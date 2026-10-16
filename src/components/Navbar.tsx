import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Menu, 
  X, 
  ArrowRight, 
  LogIn, 
  UserCheck,
  Building2,
  Sun,
  Moon,
  LogOut,
  LayoutDashboard
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import type { UserRole } from '../types';

interface NavbarProps {
  onOpenLogin: (role?: UserRole) => void;
  onOpenSignup: (role?: UserRole) => void;
  onGoToDashboard?: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  onOpenLogin, 
  onOpenSignup,
  onGoToDashboard,
  theme,
  onToggleTheme
}) => {
  const { user, profile, role, signOut } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const displayName = profile?.full_name || user?.user_metadata?.full_name || 'My Account';
  const currentRole = role || (user?.user_metadata?.role as UserRole) || null;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'Home', href: '#home' },
    { label: 'Why RentShield', href: '#problem-solution' },
    { label: 'Features', href: '#features' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Live Preview', href: '#dashboard-preview' },
    { label: 'Trust & Safety', href: '#trust' },
  ];

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header 
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled 
          ? 'bg-white/95 dark:bg-navy-950/95 backdrop-blur-md shadow-sm border-b border-slate-200/80 dark:border-navy-800 py-3.5' 
          : 'bg-white/80 dark:bg-navy-950/80 backdrop-blur-sm border-b border-slate-100 dark:border-navy-900 py-4 sm:py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          
          {/* Logo */}
          <a 
            href="#home" 
            onClick={(e) => handleLinkClick(e, '#home')}
            className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded-lg"
          >
            <div className="w-10 h-10 rounded-xl bg-navy-900 dark:bg-navy-800 border dark:border-teal-500/30 flex items-center justify-center text-teal-400 shadow-md group-hover:scale-105 transition-transform duration-200">
              <ShieldCheck className="w-6 h-6 text-teal-400" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xl tracking-tight text-navy-900 dark:text-white">
                  Rent<span className="text-teal-600 dark:text-teal-400">Shield</span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/60 dark:border-teal-800 rounded">
                  SaaS
                </span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium hidden sm:inline-block -mt-0.5">
                Rental Transparency Platform
              </span>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className="px-3 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white rounded-lg hover:bg-slate-50 dark:hover:bg-navy-850 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop Action Buttons with Theme Toggle strictly on the LEFT of the action buttons */}
          <div className="hidden md:flex items-center gap-2 lg:gap-3">
            
            {/* Theme Toggle Button (Dark or White choice icon on left side of Log In/Dashboard) */}
            <button
              onClick={onToggleTheme}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 transition-all border border-slate-200/80 dark:border-navy-700 shadow-xs flex items-center justify-center group focus:outline-none focus:ring-2 focus:ring-teal-500"
              aria-label={theme === 'dark' ? 'Switch to White Theme' : 'Switch to Dark Theme'}
              title={theme === 'dark' ? 'Switch to White Theme' : 'Switch to Dark Theme'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400 group-hover:rotate-45 transition-transform" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600 group-hover:-rotate-12 transition-transform" />
              )}
            </button>

            {user ? (
              // Authenticated State in Navbar
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-navy-850 rounded-xl border border-slate-200/60 dark:border-navy-700 text-xs font-semibold">
                  {currentRole === 'landlord' ? (
                    <Building2 className="w-3.5 h-3.5 text-navy-800 dark:text-teal-400" />
                  ) : (
                    <UserCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  )}
                  <span className="text-slate-800 dark:text-slate-200 max-w-[120px] truncate">
                    {displayName}
                  </span>
                  <span className="text-[10px] uppercase font-bold px-1 py-0.2 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 rounded border border-teal-200 dark:border-teal-800">
                    {currentRole || 'user'}
                  </span>
                </div>

                {onGoToDashboard && (
                  <button
                    onClick={onGoToDashboard}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-navy-900 dark:bg-teal-600 hover:bg-navy-800 dark:hover:bg-teal-500 rounded-xl shadow-xs transition-all"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Go to Dashboard</span>
                  </button>
                )}

                <button
                  onClick={() => signOut()}
                  className="p-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 transition-colors"
                  title="Sign Out"
                  aria-label="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              // Unauthenticated State
              <>
                {/* Log In Button */}
                <button
                  onClick={() => onOpenLogin()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-navy-900 dark:hover:text-white transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800"
                >
                  <LogIn className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <span>Log In</span>
                </button>

                {/* Get Started Button */}
                <button
                  onClick={() => onOpenSignup()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-navy-900 dark:bg-teal-600 hover:bg-navy-800 dark:hover:bg-teal-500 active:scale-[0.98] rounded-xl shadow-sm hover:shadow transition-all group"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4 text-teal-400 dark:text-white group-hover:translate-x-0.5 transition-transform" />
                </button>
              </>
            )}

          </div>

          {/* Mobile Menu & Theme Toggle */}
          <div className="flex items-center gap-1.5 md:hidden">
            {/* Mobile Theme Toggle on Left of Mobile Actions */}
            <button
              onClick={onToggleTheme}
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-navy-700 hover:bg-slate-100 dark:hover:bg-navy-800"
              aria-label={theme === 'dark' ? 'Switch to White Theme' : 'Switch to Dark Theme'}
              title={theme === 'dark' ? 'Switch to White Theme' : 'Switch to Dark Theme'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>

            {user ? (
              <button
                onClick={onGoToDashboard}
                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-navy-900 dark:bg-teal-600 rounded-lg flex items-center gap-1"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </button>
            ) : (
              <button
                onClick={() => onOpenLogin()}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-navy-700 rounded-lg hover:bg-slate-50 dark:hover:bg-navy-800"
              >
                Log In
              </button>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
              aria-label="Toggle mobile navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white dark:bg-navy-950 border-b border-slate-200 dark:border-navy-800 shadow-xl px-4 pt-3 pb-6 animate-fadeIn">
          <div className="flex flex-col space-y-1 pb-4 border-b border-slate-100 dark:border-navy-900">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className="px-3 py-2.5 rounded-lg text-base font-semibold text-slate-700 dark:text-slate-200 hover:text-navy-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-navy-900"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="pt-4 flex flex-col gap-2.5">
            {user ? (
              <div className="space-y-2">
                <div className="p-3 bg-slate-50 dark:bg-navy-900 rounded-xl border border-slate-200 dark:border-navy-800 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-xs text-slate-900 dark:text-white">{displayName}</p>
                    <p className="text-[11px] text-teal-600 dark:text-teal-400 uppercase font-semibold">{currentRole} Account</p>
                  </div>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      signOut();
                    }}
                    className="p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 rounded"
                    title="Sign Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>

                {onGoToDashboard && (
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onGoToDashboard();
                    }}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 text-sm font-bold text-white bg-navy-900 dark:bg-teal-600 hover:bg-navy-800 dark:hover:bg-teal-500 rounded-xl shadow"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Open {currentRole === 'tenant' ? 'Tenant' : 'Landlord'} Dashboard</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-1">
                  Select Your Portal
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenLogin('tenant');
                    }}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-850"
                  >
                    <UserCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    Tenant Portal
                  </button>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenLogin('landlord');
                    }}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-850"
                  >
                    <ShieldCheck className="w-4 h-4 text-navy-800 dark:text-teal-400" />
                    Landlord Portal
                  </button>
                </div>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenSignup();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 text-sm font-bold text-white bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 rounded-xl shadow mt-1"
                >
                  <span>Get Started Free</span>
                  <ArrowRight className="w-4 h-4 text-teal-400 dark:text-white" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
