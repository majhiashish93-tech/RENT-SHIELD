import React, { useState } from 'react';
import { Database, Copy, Check, ExternalLink, X, ShieldAlert, Sparkles } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

export const SupabaseConfigBanner: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // If Supabase is already configured or user dismissed the alert, don't show the banner
  if (isSupabaseConfigured || dismissed) return null;

  const sampleEnvText = `# In .env.local (root of RentShield project):
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(sampleEnvText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <>
      {/* Top Floating Notification Strip */}
      <aside 
        aria-label="Configuration status"
        className="bg-amber-500/10 dark:bg-amber-950/40 border-b border-amber-300 dark:border-amber-800/60 px-4 py-2 text-xs text-amber-900 dark:text-amber-200 transition-colors z-40 relative"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            </span>
            <span className="font-semibold">
              Phase 2 Active: Running in Sandbox Demo Mode (Supabase keys not detected in <code className="bg-amber-100 dark:bg-amber-900/60 px-1.5 py-0.5 rounded font-mono text-[11px]">.env.local</code>).
            </span>
            <span className="hidden md:inline text-amber-700 dark:text-amber-300">
              Registration, role guards, and dashboards are fully functional. Connect your Supabase project for cloud persistence.
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsOpen(true)}
              className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300 hover:text-amber-950 dark:hover:text-amber-100 underline decoration-amber-400 underline-offset-2"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Connect Supabase</span>
            </button>
            <button
              onClick={() => setDismissed(true)}
              className="p-1 text-amber-600 hover:text-amber-900 dark:text-amber-400 dark:hover:text-amber-100 rounded"
              title="Dismiss banner"
              aria-label="Dismiss banner"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Supabase Connection Setup Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-xl bg-white dark:bg-navy-900 rounded-2xl shadow-elevated border border-slate-200 dark:border-navy-800 overflow-hidden">
            
            <div className="bg-navy-900 text-white p-5 flex items-center justify-between border-b border-navy-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Connect Supabase to RentShield</h3>
                  <p className="text-xs text-slate-300">Real cloud authentication & profile persistence</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto text-xs text-slate-700 dark:text-slate-300">
              
              <div className="bg-teal-50 dark:bg-teal-950/40 p-3.5 rounded-xl border border-teal-200 dark:border-teal-800/60 flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-teal-900 dark:text-teal-200 mb-0.5">Instant Testing Ready</p>
                  <p className="text-teal-800 dark:text-teal-300">
                    You can test full Registration, Login, Tenant Dashboard, Landlord Dashboard, Role Separation, and Logout right now in Sandbox Mode! Once you provide credentials below, it automatically uses your real Supabase cloud backend.
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 dark:text-white text-sm mb-1.5 flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-navy-900 dark:bg-teal-600 text-white flex items-center justify-center text-[10px]">1</span>
                  Create free project on Supabase
                </h4>
                <p className="text-slate-500 dark:text-slate-400 mb-2 pl-6">
                  Visit <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-teal-600 dark:text-teal-400 underline font-semibold inline-flex items-center gap-0.5">supabase.com <ExternalLink className="w-3 h-3 inline" /></a> and create a new project.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 dark:text-white text-sm mb-1.5 flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-navy-900 dark:bg-teal-600 text-white flex items-center justify-center text-[10px]">2</span>
                  Add environment variables to <code className="bg-slate-100 dark:bg-navy-800 px-1 py-0.5 rounded">.env.local</code>
                </h4>
                <div className="pl-6">
                  <div className="relative bg-slate-900 text-slate-100 p-3 rounded-xl font-mono text-[11px] border border-slate-700">
                    <button
                      onClick={copyToClipboard}
                      className="absolute right-2 top-2 p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center gap-1 text-[10px]"
                      title="Copy template"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                    <pre className="overflow-x-auto pr-16">{sampleEnvText}</pre>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 dark:text-white text-sm mb-1.5 flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-navy-900 dark:bg-teal-600 text-white flex items-center justify-center text-[10px]">3</span>
                  Run Database Migration
                </h4>
                <p className="text-slate-500 dark:text-slate-400 pl-6">
                  In Supabase SQL Editor, copy and run the script in <code className="bg-slate-100 dark:bg-navy-800 px-1 py-0.5 rounded font-mono text-[11px]">supabase/schema.sql</code>. It creates the <code className="font-mono">profiles</code> table with RLS policies, role tamper protection triggers, and automatic user provisioning.
                </p>
              </div>

              <div className="bg-rose-50 dark:bg-rose-950/40 p-3 rounded-xl border border-rose-200 dark:border-rose-800/60 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <p className="text-[11px] text-rose-800 dark:text-rose-300">
                  <strong className="font-bold">Security rule:</strong> Never expose the <code className="font-mono font-bold">service_role</code> key in the frontend. Only the public <code className="font-mono font-bold">anon</code> key should be used.
                </p>
              </div>

            </div>

            <div className="bg-slate-50 dark:bg-navy-950 p-4 border-t border-slate-200 dark:border-navy-800 flex justify-end">
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 bg-navy-900 dark:bg-teal-600 text-white font-bold rounded-xl text-xs hover:bg-navy-800 dark:hover:bg-teal-500 transition-colors"
              >
                Close & Continue
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
};
