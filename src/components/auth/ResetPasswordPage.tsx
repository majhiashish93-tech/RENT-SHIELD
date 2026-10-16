import React, { useState } from 'react';
import { ShieldCheck, Lock, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { validatePasswordStrength } from '../../lib/supabase';

interface ResetPasswordPageProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export const ResetPasswordPage: React.FC<ResetPasswordPageProps> = ({ onSuccess, onCancel }) => {
  const { updateUserPassword, profile, role } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const strength = validatePasswordStrength(password);
  const passwordsMatch = password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!strength.isValid) {
      setError('Please choose a stronger password meeting all security requirements.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please retype and confirm.');
      return;
    }

    setLoading(true);
    setError(null);

    const res = await updateUserPassword(password);
    setLoading(false);

    if (res.success) {
      setSuccess(true);
      setTimeout(() => {
        onSuccess();
      }, 2000);
    } else {
      setError(res.error || 'Failed to update password. Your recovery link may have expired.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-navy-900 rounded-2xl shadow-elevated border border-slate-200 dark:border-navy-800 overflow-hidden">
        
        {/* Header */}
        <div className="bg-navy-900 text-white p-6 border-b border-navy-800 text-center">
          <div className="w-12 h-12 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-white">Create New Password</h2>
          <p className="text-xs text-slate-300 mt-1">
            Choose a secure, strong password for your RentShield account
          </p>
        </div>

        <div className="p-6">
          {success ? (
            <div className="text-center py-6 space-y-3">
              <div className="w-12 h-12 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Password Updated!</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Your password has been securely reset. Redirecting you to your {role || profile?.role || 'RentShield'} dashboard...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 rounded-xl text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* New Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter new password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-9 py-2 text-xs bg-white dark:bg-navy-850 border border-slate-200 dark:border-navy-700 text-slate-800 dark:text-white rounded-xl focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 placeholder-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Password Strength Meter */}
                {password.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-500 dark:text-slate-400">Strength:</span>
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
                    <ul className="text-[10px] space-y-0.5 text-slate-500 dark:text-slate-400 pt-1">
                      <li className={strength.hasMinLength ? 'text-teal-600 dark:text-teal-400 font-semibold' : ''}>
                        {strength.hasMinLength ? '✓' : '•'} At least 8 characters
                      </li>
                      <li className={strength.hasUppercase && strength.hasLowercase ? 'text-teal-600 dark:text-teal-400 font-semibold' : ''}>
                        {strength.hasUppercase && strength.hasLowercase ? '✓' : '•'} Uppercase & lowercase letters
                      </li>
                      <li className={strength.hasNumber ? 'text-teal-600 dark:text-teal-400 font-semibold' : ''}>
                        {strength.hasNumber ? '✓' : '•'} At least 1 number (0-9)
                      </li>
                      <li className={strength.hasSpecialChar ? 'text-teal-600 dark:text-teal-400 font-semibold' : ''}>
                        {strength.hasSpecialChar ? '✓' : '•'} At least 1 special symbol (!@#$)
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-navy-850 border border-slate-200 dark:border-navy-700 text-slate-800 dark:text-white rounded-xl focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 placeholder-slate-400"
                  />
                </div>
                {confirmPassword && (
                  <p className={`text-[10px] mt-1 font-semibold flex items-center gap-1 ${
                    passwordsMatch ? 'text-teal-600 dark:text-teal-400' : 'text-rose-500'
                  }`}>
                    {passwordsMatch ? '✓ Passwords match' : '✗ Passwords do not match'}
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={onCancel}
                  className="py-2.5 px-4 bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-navy-700 text-xs font-bold rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !strength.isValid || !passwordsMatch}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <span>Set New Password</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

      </div>
    </div>
  );
};
