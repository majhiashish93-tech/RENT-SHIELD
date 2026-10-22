import React, { useState } from 'react';
import { X, CreditCard, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import type { PaymentMethod } from '../../types';
import { formatINR } from '../../services/tenantService';

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenancyId: string;
  defaultAmount: number;
  defaultPeriod: string;
  onSubmit: (params: {
    tenancyId: string;
    billingPeriod: string;
    amountDue: number;
    amountPaid: number;
    paymentMethod: PaymentMethod;
    transactionRef: string;
    paymentDate: string;
    notes: string;
  }) => Promise<{ success: boolean; error?: string }>;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  onClose,
  tenancyId,
  defaultAmount,
  defaultPeriod,
  onSubmit,
}) => {
  const [billingPeriod, setBillingPeriod] = useState(() => defaultPeriod || new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date()));
  const [amountPaid, setAmountPaid] = useState(defaultAmount || 0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (amountPaid <= 0) {
      setError('Payment amount must be greater than zero.');
      return;
    }
    if (!transactionRef.trim()) {
      setError('Please provide a transaction UTR or reference number.');
      return;
    }

    setIsSubmitting(true);
    const res = await onSubmit({
      tenancyId,
      billingPeriod,
      amountDue: defaultAmount,
      amountPaid: Number(amountPaid),
      paymentMethod,
      transactionRef: transactionRef.trim(),
      paymentDate,
      notes: notes.trim(),
    });
    setIsSubmitting(false);

    if (res.success) {
      onClose();
    } else {
      setError(res.error || 'Failed to record payment');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white dark:bg-navy-900 rounded-2xl shadow-elevated border border-slate-200 dark:border-navy-800 overflow-hidden">
        
        {/* Header */}
        <div className="bg-navy-900 text-white p-5 flex items-center justify-between border-b border-navy-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Record Rent Payment</h3>
              <p className="text-xs text-slate-300">Add payment transaction to your official tenancy ledger</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Billing Cycle
              </label>
              <input
                type="text"
                value={billingPeriod}
                onChange={(e) => setBillingPeriod(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="e.g. October 2026"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Amount Paid (INR ₹)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={amountPaid}
                onChange={(e) => setAmountPaid(Number(e.target.value))}
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                <option value="NetBanking">NetBanking (NEFT / RTGS / IMPS)</option>
                <option value="Credit/Debit Card">Credit / Debit Card</option>
                <option value="Split UPI Settlement">Split UPI Settlement</option>
                <option value="Cheque">Bank Cheque</option>
                <option value="Cash">Cash (Manual Reconciliation)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Transaction Date
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Transaction UTR / Reference ID
            </label>
            <input
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              required
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
              placeholder="e.g. UPI-98421039824 or NEFT-CITI-00129"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              placeholder="e.g. Paid in full for October rent including shared utility"
            />
          </div>

          <div className="pt-2 flex items-center justify-between">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              <div>Total to record: <span className="font-bold text-slate-900 dark:text-white">{formatINR(amountPaid)}</span></div>
              {defaultAmount > 0 && (
                <div className="text-[11px] mt-0.5">
                  Remaining Pending Due: <span className={Math.max(0, defaultAmount - amountPaid) > 0 ? "text-amber-600 dark:text-amber-400 font-bold" : "text-emerald-600 dark:text-emerald-400 font-bold"}>
                    {formatINR(Math.max(0, defaultAmount - amountPaid))}
                  </span>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition-all disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Recording...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirm Record</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  );
};
