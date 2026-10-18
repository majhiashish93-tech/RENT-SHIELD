import React, { useState } from 'react';
import { X, AlertTriangle, Loader2 } from 'lucide-react';
import type { RentPaymentTransaction } from '../../types';
import { formatINR, formatDateIN } from '../../services/tenantService';

interface ReversePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: RentPaymentTransaction | null;
  onSubmit: (params: {
    transactionId: string;
    rentPaymentId: string;
    tenancyId: string;
    reversalReason: string;
  }) => Promise<void>;
}

export const ReversePaymentModal: React.FC<ReversePaymentModalProps> = ({
  isOpen,
  onClose,
  transaction,
  onSubmit,
}) => {
  const [reversalReason, setReversalReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !transaction) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reversalReason.trim()) {
      setError('Please provide a mandatory justification for reversing this record.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        transactionId: transaction.id,
        rentPaymentId: transaction.rent_payment_id,
        tenancyId: transaction.tenancy_id,
        reversalReason: reversalReason.trim(),
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reverse payment record.');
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
          <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Reverse Payment Record
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Audit reversal for incorrect or unverified manual entry
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/50">
            {error}
          </div>
        )}

        <div className="mb-4 p-3.5 bg-slate-50 dark:bg-navy-850 rounded-xl border border-slate-200 dark:border-navy-800 text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Receipt Ref:</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">{transaction.receipt_number}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Recorded Amount:</span>
            <span className="font-semibold text-rose-600 dark:text-rose-400">{formatINR(transaction.amount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Method:</span>
            <span className="text-slate-800 dark:text-slate-200">{transaction.payment_method}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Date Recorded:</span>
            <span className="text-slate-800 dark:text-slate-200">{formatDateIN(transaction.payment_date)}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mandatory Reason for Reversal *
            </label>
            <textarea
              required
              rows={3}
              value={reversalReason}
              onChange={(e) => setReversalReason(e.target.value)}
              placeholder="e.g. Bounced cheque / payment amount erroneously entered twice"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none resize-none"
            />
          </div>

          <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Note: This transaction will be marked as reversed in the audit trail. Historical data is preserved and the remaining rent balance will automatically adjust.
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
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Execute Reversal</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
