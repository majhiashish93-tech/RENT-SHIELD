import React, { useState } from 'react';
import { X, Users, Mail, Loader2 } from 'lucide-react';
import type { Property, PropertyUnit } from '../../types';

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
}

export const ConnectTenantModal: React.FC<ConnectTenantModalProps> = ({
  isOpen,
  onClose,
  properties,
  units,
  onSubmit,
}) => {
  const defaultProp = properties[0];
  const [selectedPropertyId, setSelectedPropertyId] = useState(defaultProp?.id || '');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [tenantEmail, setTenantEmail] = useState('');
  const [rentAmount, setRentAmount] = useState(defaultProp?.monthly_rent ? String(defaultProp.monthly_rent) : '25000');
  const [securityDeposit, setSecurityDeposit] = useState(defaultProp?.security_deposit ? String(defaultProp.security_deposit) : '150000');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [dueDayOfMonth, setDueDayOfMonth] = useState('5');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter units for selected property
  const propertyUnits = units.filter(u => u.property_id === selectedPropertyId);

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
    } else {
      setSelectedUnitId('');
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPropertyId) {
      setError('Please select a property.');
      return;
    }
    if (!tenantEmail.trim() || !tenantEmail.includes('@')) {
      setError('Please provide a valid tenant email address.');
      return;
    }
    const rentNum = parseFloat(rentAmount);
    if (isNaN(rentNum) || rentNum <= 0) {
      setError('Please enter a valid rent amount.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        propertyId: selectedPropertyId,
        propertyUnitId: selectedUnitId || undefined,
        tenantEmail: tenantEmail.trim(),
        rentAmount: rentNum,
        securityDeposit: parseFloat(securityDeposit) || 0,
        startDate,
        endDate: endDate ? endDate : undefined,
        dueDayOfMonth: parseInt(dueDayOfMonth) || 5,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to connect tenant.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-navy-900 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-elevated border border-slate-200 dark:border-navy-800 relative max-h-[90vh] overflow-y-auto">
        
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Connect Tenant &amp; Create Lease
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Link a verified tenant account to a property unit in Supabase
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/50">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Property *
              </label>
              <select
                value={selectedPropertyId}
                onChange={(e) => handlePropertyChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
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
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
              When the tenant signs into RentShield with this email, they will automatically see their lease dashboard.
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
                min="0"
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
                step="5000"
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

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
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
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Connecting Tenant...</span>
                </>
              ) : (
                <span>Activate Tenancy</span>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
