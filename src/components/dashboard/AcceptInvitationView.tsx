import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Building2, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  ArrowRight,
  Lock,
  Home
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import type { TenancyInvitation, UserRole } from '../../types';
import { fetchInvitationByToken, acceptTenancyInvitation, formatINR, formatDateIN } from '../../services/tenantService';

interface AcceptInvitationViewProps {
  token: string | null;
  onOpenLogin: (role?: UserRole) => void;
  onOpenSignup: (role?: UserRole) => void;
  onAcceptSuccess: () => void;
  onGoHome: () => void;
}

export const AcceptInvitationView: React.FC<AcceptInvitationViewProps> = ({
  token,
  onOpenLogin,
  onOpenSignup,
  onAcceptSuccess,
  onGoHome,
}) => {
  const { user, role } = useAuth();
  const [invitation, setInvitation] = useState<TenancyInvitation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isAccepting, setIsAccepting] = useState(false);
  const [acceptSuccess, setAcceptSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('No invitation token found in the URL. Please verify your invitation link.');
      setIsLoading(false);
      return;
    }

    let isCurrent = true;
    setIsLoading(true);
    setError(null);

    fetchInvitationByToken(token).then(({ data, error: fetchErr }) => {
      if (!isCurrent) return;
      if (fetchErr) {
        setError(fetchErr);
        if (data) setInvitation(data);
      } else if (data) {
        setInvitation(data);
      }
      setIsLoading(false);
    });

    return () => {
      isCurrent = false;
    };
  }, [token]);

  const handleAccept = async () => {
    if (!token || !user?.id) return;
    setIsAccepting(true);
    setError(null);

    const { error: acceptErr } = await acceptTenancyInvitation({
      token,
      tenantId: user.id,
    });

    if (acceptErr) {
      setError(acceptErr);
      setIsAccepting(false);
    } else {
      setAcceptSuccess(true);
      setIsAccepting(false);
      setTimeout(() => {
        onAcceptSuccess();
      }, 2000);
    }
  };

  const currentRole = role || (user?.user_metadata?.role as UserRole);

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-10 h-10 text-teal-500 animate-spin mb-4" />
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
          Loading Lease Invitation...
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          Verifying security token and retrieving contract details
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto py-12 px-4 sm:px-6 animate-fadeIn">
      <div className="bg-white dark:bg-navy-900 rounded-3xl p-6 sm:p-8 shadow-elevated border border-slate-200 dark:border-navy-800 space-y-6">
        
        {/* Banner / Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-3xl bg-teal-50 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-800 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto shadow-sm">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-800">
            Official Lease Invitation
          </span>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">
            {acceptSuccess ? 'Tenancy Activated!' : 'Welcome to Your New Home'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {acceptSuccess
              ? 'Your contract is active and recorded in the database. Redirecting to your Tenant Dashboard...'
              : 'Review the verified rental terms below to accept your tenancy agreement.'}
          </p>
        </div>

        {/* Error Notice */}
        {error && !acceptSuccess && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 flex items-start gap-2.5 text-rose-700 dark:text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Invitation Notice:</strong>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Success Notice */}
        {acceptSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center gap-3 text-emerald-800 dark:text-emerald-300 text-xs">
            <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
            <div>
              <p className="font-bold text-sm">Agreement Successfully Linked!</p>
              <p className="text-[11px] mt-0.5">Welcome aboard. Your initial invoice and rental ledger are now available.</p>
            </div>
          </div>
        )}

        {/* Property & Contract Preview Card */}
        {invitation && (
          <div className="space-y-4">
            {/* Property Header */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-teal-100 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    {invitation.property?.name || 'Rental Property'}
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                    {invitation.property?.property_type || 'Apartment'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {invitation.property?.address}, {invitation.property?.city}
                </p>
                {invitation.unit && (
                  <p className="text-xs font-semibold text-teal-600 dark:text-teal-400 mt-1">
                    Assigned Unit: {invitation.unit.unit_number} ({invitation.unit.bedrooms} Bed &bull; {invitation.unit.bathrooms} Bath)
                  </p>
                )}
              </div>
            </div>

            {/* Financial Terms */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Monthly Rent</span>
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatINR(invitation.rent_amount)}
                </p>
                <p className="text-[10px] text-slate-400">Due {invitation.due_day_of_month}th of month</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Security Deposit</span>
                <p className="text-lg font-bold text-teal-600 dark:text-teal-400 mt-0.5">
                  {formatINR(invitation.security_deposit || 0)}
                </p>
                <p className="text-[10px] text-slate-400">Escrow protected</p>
              </div>
            </div>

            {/* Terms Summary */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Lease Start:</span>
                <strong className="text-slate-800 dark:text-slate-200">{formatDateIN(invitation.start_date)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Lease End:</span>
                <strong className="text-slate-800 dark:text-slate-200">
                  {invitation.end_date ? formatDateIN(invitation.end_date) : 'Open-ended Agreement'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Offered by Landlord:</span>
                <span className="text-slate-700 dark:text-slate-300 font-medium">
                  {invitation.landlord?.full_name || invitation.landlord?.email || 'Property Owner'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Invited Email:</span>
                <span className="text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                  {invitation.tenant_email}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Authentication & Action Buttons */}
        {!acceptSuccess && (
          <div className="space-y-3 pt-2">
            {!user ? (
              /* Scenario A: User is not authenticated */
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>
                    Please create an account or sign in as a <strong>Tenant</strong> to accept this lease.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => onOpenSignup('tenant')}
                    className="py-3 px-4 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow transition-all text-center flex items-center justify-center gap-1.5"
                  >
                    <span>Create Tenant Account</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onOpenLogin('tenant')}
                    className="py-3 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-750 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl transition-all text-center"
                  >
                    Sign In
                  </button>
                </div>
              </div>
            ) : currentRole === 'landlord' ? (
              /* Scenario B: User logged in as Landlord */
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 space-y-2">
                <p className="font-bold">Signed in as a Landlord</p>
                <p className="text-[11px] leading-relaxed">
                  You are currently logged in with a landlord account ({user.email}). Lease invitations must be accepted by a registered tenant account. Please sign out and sign in with your tenant account.
                </p>
              </div>
            ) : (
              /* Scenario C: User logged in as Tenant */
              <div className="space-y-2">
                <button
                  onClick={handleAccept}
                  disabled={isAccepting || Boolean(error)}
                  className="w-full py-3.5 bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isAccepting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Activating Tenancy Contract...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Accept Lease Agreement &amp; Activate</span>
                    </>
                  )}
                </button>
                <p className="text-[11px] text-center text-slate-400">
                  By clicking accept, this lease agreement activates immediately in your RentShield tenant portal.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Back to Home Link */}
        <div className="text-center pt-2">
          <button
            onClick={onGoHome}
            className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors inline-flex items-center gap-1"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Return to Homepage</span>
          </button>
        </div>

      </div>
    </div>
  );
};
