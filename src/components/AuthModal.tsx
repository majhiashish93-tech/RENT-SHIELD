import React, { useState, useEffect } from 'react';
import { 
  X, 
  ShieldCheck, 
  UserCheck, 
  Building2, 
  ArrowRight, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  AlertCircle,
  Loader2
} from 'lucide-react';
import type { UserRole } from '../types';
import { useAuth } from '../context/useAuth';
import { validatePasswordStrength } from '../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'login' | 'signup';
  initialRole?: UserRole;
  onClose: () => void;
  onSuccess: (role: UserRole, email: string) => void;
  onOpenForgotPassword: (email?: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  initialRole = 'tenant',
  onClose,
  onSuccess,
  onOpenForgotPassword,
}) => {
  const { signIn, signUp, isConfigured } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [emailVerificationSent, setEmailVerificationSent] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const strength = validatePasswordStrength(password);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isEmailValid = emailRegex.test(email.trim());
  const passwordsMatch = password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validation checks
    if (!email.trim() || !isEmailValid) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setErrorMessage('Please enter your full name.');
        return;
      }
      if (!strength.isValid) {
        setErrorMessage('Password does not meet the minimum security requirements.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match. Please verify.');
        return;
      }

      setIsLoading(true);
      const res = await signUp(fullName, email, password, role);
      setIsLoading(false);

      if (res.success) {
        if (res.requiresEmailConfirmation) {
          setEmailVerificationSent(true);
        } else {
          onSuccess(res.role || role, email);
          onClose();
        }
      } else {
        setErrorMessage(res.error || 'Registration failed. Please try again.');
      }
    } else {
      // Login mode
      setIsLoading(true);
      const res = await signIn(email, password);
      setIsLoading(false);

      if (res.success) {
        onSuccess(res.role || role, email);
        onClose();
      } else {
        setErrorMessage(res.error || 'Authentication failed. Please check your credentials.');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
      <div 
        className="relative w-full max-w-md bg-white dark:bg-navy-900 rounded-2xl shadow-elevated border border-slate-200 dark:border-navy-800 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="bg-navy-900 text-white p-5 flex items-center justify-between border-b border-navy-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Rent<span className="text-teal-400">Shield</span> Account
              </h3>
              <p className="text-[11px] text-slate-300">
                {mode === 'login' ? 'Sign in to access your protected dashboard' : 'Create your role-based rental hub'}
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

        {/* Modal Body */}
        <div className="p-5 sm:p-6 max-h-[85vh] overflow-y-auto">

          {/* Email Verification Sent Screen */}
          {emailVerificationSent ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto border border-teal-200 dark:border-teal-800">
                <Mail className="w-7 h-7" />
              </div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white">Verify Your Email Address</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm mx-auto">
                A verification link has been sent to <strong className="font-semibold text-slate-900 dark:text-white">{email}</strong>. Please check your inbox and click the link to activate your <span className="capitalize font-semibold">{role}</span> account.
              </p>
              <div className="p-3 bg-slate-50 dark:bg-navy-850 rounded-xl border border-slate-200 dark:border-navy-800 text-[11px] text-slate-500 dark:text-slate-400 text-left">
                <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Didn't receive an email?</p>
                <p>Check your Spam folder, or turn off "Confirm email" in Supabase Auth settings for instant registration in testing environments.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEmailVerificationSent(false);
                  setMode('login');
                }}
                className="w-full py-2.5 px-4 bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
              >
                Proceed to Sign In
              </button>
            </div>
          ) : (
            <>
              {/* Mode Switcher */}
              <div className="flex rounded-xl bg-slate-100 dark:bg-navy-950 p-1 mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMessage(null);
                  }}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    mode === 'login'
                      ? 'bg-white dark:bg-navy-800 text-navy-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMessage(null);
                  }}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    mode === 'signup'
                      ? 'bg-white dark:bg-navy-800 text-navy-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {/* Account Role Selection */}
              <div className="mb-4">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Account Role / Profile Type:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('tenant')}
                    className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                      role === 'tenant'
                        ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 ring-1 ring-teal-500 shadow-xs'
                        : 'border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-navy-600'
                    }`}
                  >
                    <UserCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span>Tenant / Renter</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('landlord')}
                    className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                      role === 'landlord'
                        ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 ring-1 ring-teal-500 shadow-xs'
                        : 'border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-navy-600'
                    }`}
                  >
                    <Building2 className="w-4 h-4 text-navy-900 dark:text-teal-400" />
                    <span>Landlord / Owner</span>
                  </button>
                </div>
              </div>

              {!isConfigured && (
                <div className="mb-3.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Real Supabase Connection Required</p>
                    <p className="text-[11px] mt-0.5 text-amber-700 dark:text-amber-300">
                      Configure your Supabase keys in <code className="font-mono font-semibold">.env.local</code> to enable real database authentication.
                    </p>
                  </div>
                </div>
              )}

              {/* Error Alert */}
              {errorMessage && (
                <div className="mb-3 p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 rounded-xl text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2 animate-fadeIn">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                
                {/* Full Name (Sign Up only) */}
                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Full Legal Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={role === 'tenant' ? 'Elena Rostova' : 'Marcus Vance'}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-navy-850 border border-slate-200 dark:border-navy-700 text-slate-800 dark:text-white rounded-xl focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 placeholder-slate-400"
                    />
                  </div>
                )}

                {/* Email Address */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-navy-850 border text-slate-800 dark:text-white rounded-xl focus:outline-none focus:ring-1 placeholder-slate-400 ${
                        email.length > 0 && !isEmailValid
                          ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500'
                          : 'border-slate-200 dark:border-navy-700 focus:border-teal-500 focus:ring-teal-500'
                      }`}
                    />
                  </div>
                  {email.length > 0 && !isEmailValid && (
                    <p className="text-[10px] text-rose-500 mt-1">Please enter a valid email address.</p>
                  )}
                </div>

                {/* Password Field */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Password
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenForgotPassword(email);
                        }}
                        className="text-[11px] text-teal-700 dark:text-teal-400 hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-9 py-2 text-xs bg-white dark:bg-navy-850 border border-slate-200 dark:border-navy-700 text-slate-800 dark:text-white rounded-xl focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 placeholder-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Password Strength Indicator (Sign Up only) */}
                  {mode === 'signup' && password.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-500 dark:text-slate-400">Password Strength:</span>
                        <span className={`font-bold ${
                          strength.score <= 1 ? 'text-rose-600 dark:text-rose-400' :
                          strength.score === 2 ? 'text-amber-600 dark:text-amber-400' :
                          strength.score === 3 ? 'text-teal-600 dark:text-teal-400' :
                          'text-emerald-600 dark:text-emerald-400'
                        }`}>
                          {strength.label}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 h-1.5">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            className={`rounded-full transition-all duration-300 ${
                              step <= strength.score
                                ? strength.score <= 1
                                  ? 'bg-rose-500'
                                  : strength.score === 2
                                  ? 'bg-amber-500'
                                  : 'bg-teal-500'
                                : 'bg-slate-200 dark:bg-navy-800'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 grid grid-cols-2 gap-1 pt-1">
                        <span className={strength.hasMinLength ? 'text-teal-600 dark:text-teal-400 font-semibold' : ''}>
                          {strength.hasMinLength ? '✓' : '•'} 8+ Characters
                        </span>
                        <span className={strength.hasUppercase && strength.hasLowercase ? 'text-teal-600 dark:text-teal-400 font-semibold' : ''}>
                          {strength.hasUppercase && strength.hasLowercase ? '✓' : '•'} Upper & Lower
                        </span>
                        <span className={strength.hasNumber ? 'text-teal-600 dark:text-teal-400 font-semibold' : ''}>
                          {strength.hasNumber ? '✓' : '•'} 1+ Number
                        </span>
                        <span className={strength.hasSpecialChar ? 'text-teal-600 dark:text-teal-400 font-semibold' : ''}>
                          {strength.hasSpecialChar ? '✓' : '•'} 1+ Symbol (!@#$)
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Confirm Password (Sign Up only) */}
                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        placeholder="Re-type password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full pl-9 pr-9 py-2 text-xs bg-white dark:bg-navy-850 border border-slate-200 dark:border-navy-700 text-slate-800 dark:text-white rounded-xl focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 placeholder-slate-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {confirmPassword.length > 0 && (
                      <p className={`text-[10px] mt-1 font-semibold ${
                        passwordsMatch ? 'text-teal-600 dark:text-teal-400' : 'text-rose-500'
                      }`}>
                        {passwordsMatch ? '✓ Passwords match' : '✗ Passwords do not match'}
                      </p>
                    )}
                  </div>
                )}

                {/* Submit Action */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all mt-4 disabled:opacity-75"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{mode === 'login' ? 'Authenticating...' : 'Creating Account...'}</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {mode === 'login' 
                          ? `Sign In as ${role === 'tenant' ? 'Tenant' : 'Landlord'}` 
                          : `Register as ${role === 'tenant' ? 'Tenant' : 'Landlord'}`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-teal-400 dark:text-white" />
                    </>
                  )}
                </button>

              </form>

              {/* Security Footnote */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-navy-800 text-center">
                <p className="text-[11px] text-slate-400">
                  Protected by encrypted sessions &bull; No sensitive card details stored
                </p>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
};
