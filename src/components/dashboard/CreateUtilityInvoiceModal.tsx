import React, { useState } from 'react';
import { X, Zap, Loader2 } from 'lucide-react';
import type { Tenancy, UtilityType } from '../../types';

interface CreateUtilityInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenancies: Tenancy[];
  onSubmit: (data: {
    tenancyId: string;
    tenantId?: string;
    utilityType: UtilityType;
    providerName?: string;
    billingPeriod: string;
    amount: number;
    dueDate: string;
  }) => Promise<void>;
}

export const CreateUtilityInvoiceModal: React.FC<CreateUtilityInvoiceModalProps> = ({
  isOpen,
  onClose,
  tenancies,
  onSubmit,
}) => {
  const [selectedTenancyId, setSelectedTenancyId] = useState(tenancies[0]?.id || '');
  const [utilityType, setUtilityType] = useState<UtilityType>('electricity');
  const [providerName, setProviderName] = useState('BESCOM Electricity');
  const [billingPeriod, setBillingPeriod] = useState(() => {
    const d = new Date();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
  });
  const [amount, setAmount] = useState('1850');
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (tenancies.length > 0) {
      if (!selectedTenancyId || !tenancies.some(t => t.id === selectedTenancyId)) {
        setSelectedTenancyId(tenancies[0].id);
      }
    }
  }, [tenancies, selectedTenancyId, isOpen]);

  if (!isOpen) return null;

  const currentTenancyId = selectedTenancyId || (tenancies.length > 0 ? tenancies[0].id : '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTenancyId) {
      setError('Please select a tenancy.');
      return;
    }
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setError('Please enter a valid bill amount.');
      return;
    }

    const currentTen = tenancies.find(t => t.id === currentTenancyId);

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        tenancyId: currentTenancyId,
        tenantId: currentTen?.tenant_id,
        utilityType,
        providerName: providerName.trim(),
        billingPeriod,
        amount: amountNum,
        dueDate,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate utility invoice.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-navy-900 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-elevated border border-slate-200 dark:border-navy-800 relative">
        
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Create Utility Bill Invoice
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bill electricity, water, or building maintenance to tenant
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/50">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Tenant &amp; Unit *
            </label>
            <select
              value={currentTenancyId}
              onChange={(e) => setSelectedTenancyId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            >
              {tenancies.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tenant?.full_name || t.tenant?.email || 'Tenant'} - {t.property?.name || 'Property'}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Utility Type *
              </label>
              <select
                value={utilityType}
                onChange={(e) => {
                  const val = e.target.value as UtilityType;
                  setUtilityType(val);
                  if (val === 'electricity') setProviderName('BESCOM Electricity');
                  else if (val === 'water') setProviderName('BWSSB Water');
                  else if (val === 'maintenance') setProviderName('Society Maintenance');
                  else if (val === 'piped_gas') setProviderName('GAIL Gas');
                  else if (val === 'internet') setProviderName('ACT Fibernet');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              >
                <option value="electricity">Electricity</option>
                <option value="water">Water &amp; Sewerage</option>
                <option value="maintenance">Society Maintenance</option>
                <option value="piped_gas">Piped Natural Gas</option>
                <option value="internet">Broadband Internet</option>
                <option value="other">Other Split Utility</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Provider / Agency Name
              </label>
              <input
                type="text"
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
                placeholder="e.g. BESCOM, BWSSB"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Billing Period *
              </label>
              <input
                type="text"
                required
                value={billingPeriod}
                onChange={(e) => setBillingPeriod(e.target.value)}
                placeholder="e.g. October 2026"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Bill Amount (₹) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="50"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Payment Due Date *
            </label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            />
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
                  <span>Dispatching Invoice...</span>
                </>
              ) : (
                <span>Dispatch Bill to Tenant</span>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
