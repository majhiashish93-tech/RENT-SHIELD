import React, { useState } from 'react';
import { X, ShieldAlert, Loader2 } from 'lucide-react';
import type { Tenancy, SecurityDeposit } from '../../types';
import { formatINR } from '../../services/tenantService';

interface RecordDepositDeductionModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenancies: Tenancy[];
  securityDeposits: SecurityDeposit[];
  onSubmit: (params: {
    tenancyId: string;
    depositId: string;
    amount: number;
    reason: string;
  }) => Promise<void>;
}

export const RecordDepositDeductionModal: React.FC<RecordDepositDeductionModalProps> = ({
  isOpen,
  onClose,
  tenancies,
  securityDeposits,
  onSubmit,
}) => {
  const [selectedTenancyId, setSelectedTenancyId] = useState(() => tenancies[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync tenancy selection if props load asynchronously
  React.useEffect(() => {
    if (tenancies.length > 0 && !selectedTenancyId) {
      setSelectedTenancyId(tenancies[0].id);
    }
  }, [tenancies, selectedTenancyId]);

  if (!isOpen) return null;

  const currentTenancyId = selectedTenancyId || (tenancies.length > 0 ? tenancies[0].id : '');
  const currentDeposit = securityDeposits.find(d => d.tenancy_id === currentTenancyId);

  const totalDeposit = Number(currentDeposit?.deposit_amount || 0);
  const deductions = Number(currentDeposit?.deductions_amount || 0);
  const refunded = Number(currentDeposit?.amount_returned || 0);
  const availableBalance = Math.max(0, totalDeposit - deductions - refunded);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTenancyId) {
      setError('Please select a tenancy.');
      return;
    }
    if (!currentDeposit) {
      setError('No security deposit record exists for this tenancy.');
      return;
    }
    const deductionNum = parseFloat(amount);
    if (isNaN(deductionNum) || deductionNum <= 0) {
      setError('Please enter a valid deduction amount.');
      return;
    }
    if (deductionNum > availableBalance) {
      setError(`Deduction amount exceeds remaining deposit balance of ${formatINR(availableBalance)}.`);
      return;
    }
    if (!reason.trim()) {
      setError('Please provide a documented reason for this deduction.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        tenancyId: currentTenancyId,
        depositId: currentDeposit.id,
        amount: deductionNum,
        reason: reason.trim(),
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to record deposit deduction.');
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
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Record Deposit Deduction
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Apply documented deductions for repairs or unpaid dues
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
              Select Tenancy *
            </label>
            <select
              value={currentTenancyId}
              onChange={(e) => {
                setSelectedTenancyId(e.target.value);
                setAmount('');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            >
              {tenancies.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tenant?.full_name || t.tenant?.email || 'Tenant'} - {t.property?.name || 'Property'}
                </option>
              ))}
            </select>
          </div>

          {currentDeposit && (
            <div className="p-3 bg-slate-50 dark:bg-navy-850 rounded-xl border border-slate-200 dark:border-navy-800 text-xs space-y-1">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Original Deposit:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{formatINR(totalDeposit)}</span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Current Deductions:</span>
                <span className="text-rose-600 dark:text-rose-400 font-semibold">{formatINR(deductions)}</span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Refunded so far:</span>
                <span className="text-slate-700 dark:text-slate-300 font-semibold">{formatINR(refunded)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-navy-700">
                <span>Available Balance:</span>
                <span className="text-teal-600 dark:text-teal-400">{formatINR(availableBalance)}</span>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Deduction Amount (₹) *
            </label>
            <input
              type="number"
              required
              min="1"
              max={availableBalance}
              step="100"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`Max ${formatINR(availableBalance)}`}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Deduction Reason *
            </label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Wall repainting & deep cleaning charges upon inspection"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || availableBalance <= 0}
              className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Confirm Deduction</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
