import React, { useState, useEffect } from 'react';
import { X, Users, Mail, Loader2, Link as LinkIcon, Copy, Check, ShieldCheck, AlertCircle } from 'lucide-react';
import type { Property, PropertyUnit, TenancyInvitation } from '../../types';

interface ConnectTenantModalProps {
  isOpen: boolean;
  onClose: () => void;
  properties: Property[];
  units: PropertyUnit[];
  onSubmit: (data: {
    propertyId: string;
    propertyUnitId?: string;
    tenantEmail: string;
    rentAmount: number;
    securityDeposit: number;
    startDate: string;
    endDate?: string;
    dueDayOfMonth: number;
  }) => Promise<void>;
  onGenerateInvite?: (data: {
    propertyId: string;
    propertyUnitId?: string;
    tenantEmail: string;
    rentAmount: number;
    securityDeposit: number;
    startDate: string;
    endDate?: string;
    dueDayOfMonth: number;
  }) => Promise<{ invitation: TenancyInvitation; inviteUrl: string }>;
}

export const ConnectTenantModal: React.FC<ConnectTenantModalProps> = ({
  isOpen,
  onClose,
  properties,
  units,
  onSubmit,
  onGenerateInvite,
}) => {
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [tenantEmail, setTenantEmail] = useState('');
  const [rentAmount, setRentAmount] = useState('25000');
  const [securityDeposit, setSecurityDeposit] = useState('150000');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [dueDayOfMonth, setDueDayOfMonth] = useState('5');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingInvite, setIsGeneratingInvite] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Invitation generated result state
  const [generatedInvite, setGeneratedInvite] = useState<{ invitation: TenancyInvitation; inviteUrl: string } | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  // Sync selectedPropertyId whenever properties or isOpen changes
  useEffect(() => {
    if (properties.length > 0) {
      if (!selectedPropertyId || !properties.some(p => p.id === selectedPropertyId)) {
        const firstProp = properties[0];
        setSelectedPropertyId(firstProp.id);
        if (firstProp.monthly_rent) {
          setRentAmount(String(firstProp.monthly_rent));
          setSecurityDeposit(String(firstProp.security_deposit || firstProp.monthly_rent * 6));
        }
      }
    }
  }, [properties, selectedPropertyId, isOpen]);

  // When selected property changes, auto-select first unit
  const handlePropertyChange = (newPropId: string) => {
    setSelectedPropertyId(newPropId);
    const activeProp = properties.find(p => p.id === newPropId);
    if (activeProp && activeProp.monthly_rent) {
      setRentAmount(String(activeProp.monthly_rent));
      setSecurityDeposit(String(activeProp.security_deposit || activeProp.monthly_rent * 6));
    }
    const matchingUnits = units.filter(u => u.property_id === newPropId);
    if (matchingUnits.length > 0) {
      setSelectedUnitId(matchingUnits[0].id);
      if (matchingUnits[0].monthly_rent) {
        setRentAmount(String(matchingUnits[0].monthly_rent));
      }
    } else {
      setSelectedUnitId('');
    }
  };

  if (!isOpen) return null;

  // Filter units for selected property
  const currentPropId = selectedPropertyId || (properties.length > 0 ? properties[0].id : '');
  const propertyUnits = units.filter(u => u.property_id === currentPropId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectivePropId = selectedPropertyId || (properties.length > 0 ? properties[0].id : '');
    if (!effectivePropId) {
      setError('Please select a property.');
      return;
    }
    const cleanEmail = tenantEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please provide a valid tenant email address.');
      return;
    }
    const rentNum = parseFloat(rentAmount);
    if (isNaN(rentNum) || rentNum <= 0) {
      setError('Please enter a valid monthly rent amount.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        propertyId: effectivePropId,
        propertyUnitId: selectedUnitId || undefined,
        tenantEmail: cleanEmail,
        rentAmount: rentNum,
        securityDeposit: parseFloat(securityDeposit) || 0,
        startDate,
        endDate: endDate ? endDate : undefined,
        dueDayOfMonth: parseInt(dueDayOfMonth, 10) || 5,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to connect tenant.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateInviteInstead = async () => {
    if (!onGenerateInvite) return;
    const effectivePropId = selectedPropertyId || (properties.length > 0 ? properties[0].id : '');
    if (!effectivePropId) {
      setError('Please select a property.');
      return;
    }
    const cleanEmail = tenantEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter the tenant email address.');
      return;
    }

    setIsGeneratingInvite(true);
    setError(null);

    try {
      const res = await onGenerateInvite({
        propertyId: effectivePropId,
        propertyUnitId: selectedUnitId || undefined,
        tenantEmail: cleanEmail,
        rentAmount: parseFloat(rentAmount) || 20000,
        securityDeposit: parseFloat(securityDeposit) || 0,
        startDate,
        endDate: endDate || undefined,
        dueDayOfMonth: parseInt(dueDayOfMonth, 10) || 5,
      });

      setGeneratedInvite(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate invitation link.');
    } finally {
      setIsGeneratingInvite(false);
    }
  };

  const handleCopyLink = () => {
    if (!generatedInvite?.inviteUrl) return;
    navigator.clipboard.writeText(generatedInvite.inviteUrl);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 3000);
  };

  const handleResetAndClose = () => {
    setGeneratedInvite(null);
    setIsCopied(false);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-navy-900 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-elevated border border-slate-200 dark:border-navy-800 relative max-h-[90vh] overflow-y-auto">
        
        <button
          onClick={handleResetAndClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* INVITATION GENERATED VIEW */}
        {generatedInvite ? (
          <div className="space-y-5 animate-fadeIn">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Invitation Link Created
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Share this secure onboarding link with <strong>{generatedInvite.invitation.tenant_email}</strong>.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950/80 border border-slate-200 dark:border-navy-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Invitation Token Link</span>
                <span className="text-[10px] text-amber-500 dark:text-amber-400 font-bold">Expires in 7 days</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={generatedInvite.inviteUrl}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-slate-700 dark:text-slate-200 font-mono text-xs select-all outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 ${
                    isCopied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-teal-600 hover:bg-teal-500 text-white'
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              When your tenant opens this link, they will sign up or log in, review the lease terms, and accept the contract to activate their tenancy.
            </p>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-750 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* FORM VIEW */
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Connect Tenant &amp; Create Lease
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Link a tenant account to a property unit in Supabase
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/50 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                {/* Helpful recovery button if tenant has not registered yet */}
                {onGenerateInvite && error.includes('No registered tenant found') && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleCreateInviteInstead}
                      disabled={isGeneratingInvite}
                      className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors"
                    >
                      {isGeneratingInvite ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <LinkIcon className="w-3.5 h-3.5" />
                      )}
                      <span>Generate Invitation Link for &ldquo;{tenantEmail}&rdquo;</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Property *
                  </label>
                  <select
                    value={currentPropId}
                    onChange={(e) => handlePropertyChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                    required
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Unit / Door
                  </label>
                  <select
                    value={selectedUnitId}
                    onChange={(e) => setSelectedUnitId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                  >
                    <option value="">Default Unit</option>
                    {propertyUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.unit_number} ({u.occupancy_status})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tenant Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={tenantEmail}
                    onChange={(e) => setTenantEmail(e.target.value)}
                    placeholder="tenant@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none font-mono"
                  />
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  If the tenant is already registered, this links their lease immediately. If they are new, you can also generate an invitation link below.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Monthly Rent (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="500"
                    value={rentAmount}
                    onChange={(e) => setRentAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Security Deposit (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    End Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Due Day (1-28)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="28"
                    value={dueDayOfMonth}
                    onChange={(e) => setDueDayOfMonth(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                {onGenerateInvite ? (
                  <button
                    type="button"
                    onClick={handleCreateInviteInstead}
                    disabled={isGeneratingInvite || isSubmitting}
                    className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-semibold flex items-center gap-1"
                  >
                    <LinkIcon className="w-3.5 h-3.5" />
                    <span>Create invitation link instead</span>
                  </button>
                ) : <div />}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetAndClose}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2.5 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Connecting Tenant...</span>
                      </>
                    ) : (
                      <span>Activate Tenancy</span>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

      </div>
    </div>
  );
};
