import React, { useState } from 'react';
import { X, RotateCcw, Loader2 } from 'lucide-react';
import type { Tenancy, SecurityDeposit, PaymentMethod } from '../../types';
import { formatINR } from '../../services/tenantService';

interface RecordDepositRefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenancies: Tenancy[];
  securityDeposits: SecurityDeposit[];
  onSubmit: (params: {
    tenancyId: string;
    depositId: string;
    amount: number;
    paymentMethod: PaymentMethod;
    transactionRef?: string;
    notes?: string;
  }) => Promise<void>;
}

export const RecordDepositRefundModal: React.FC<RecordDepositRefundModalProps> = ({
  isOpen,
  onClose,
  tenancies,
  securityDeposits,
  onSubmit,
}) => {
  const [selectedTenancyId, setSelectedTenancyId] = useState(() => tenancies[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('NetBanking');
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    const refundNum = parseFloat(amount);
    if (isNaN(refundNum) || refundNum <= 0) {
      setError('Please enter a valid refund amount.');
      return;
    }
    if (refundNum > availableBalance) {
      setError(`Refund amount exceeds remaining deposit balance of ${formatINR(availableBalance)}.`);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        tenancyId: currentTenancyId,
        depositId: currentDeposit.id,
        amount: refundNum,
        paymentMethod,
        transactionRef: transactionRef.trim() || `REFUND-${Date.now().toString().slice(-6)}`,
        notes: notes.trim(),
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to record deposit refund.');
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
          <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Record Deposit Refund
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Disburse security deposit funds returned to tenant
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
                <span>Deductions Applied:</span>
                <span className="text-rose-600 dark:text-rose-400 font-semibold">{formatINR(deductions)}</span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Already Refunded:</span>
                <span className="text-slate-700 dark:text-slate-300 font-semibold">{formatINR(refunded)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-navy-700">
                <span>Remaining Refundable Balance:</span>
                <span className="text-teal-600 dark:text-teal-400">{formatINR(availableBalance)}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Refund Amount (₹) *
              </label>
              <input
                type="number"
                required
                min="1"
                max={availableBalance}
                step="500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={`Max ${formatINR(availableBalance)}`}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Disbursement Method *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              >
                <option value="NetBanking">NetBanking / NEFT</option>
                <option value="UPI">UPI</option>
                <option value="Cheque">Bank Cheque</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              UTR / Bank Transaction Reference
            </label>
            <input
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="e.g. NEFT-992817265"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Settlement Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Key handover completed and full deposit balance returned"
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
              className="px-5 py-2.5 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Record Refund</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
