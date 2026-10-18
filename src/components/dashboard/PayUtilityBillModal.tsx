import React, { useState } from 'react';
import { X, Zap, Loader2 } from 'lucide-react';
import type { UtilityBill, PaymentMethod } from '../../types';
import { formatINR, formatDateIN } from '../../services/tenantService';

interface PayUtilityBillModalProps {
  isOpen: boolean;
  onClose: () => void;
  bill: UtilityBill | null;
  tenancyId: string;
  isLandlord?: boolean;
  onSubmit: (params: {
    billId: string;
    amountPaid: number;
    paymentMethod: PaymentMethod;
    transactionRef: string;
    notes?: string;
  }) => Promise<void>;
}

export const PayUtilityBillModal: React.FC<PayUtilityBillModalProps> = ({
  isOpen,
  onClose,
  bill,
  isLandlord = false,
  onSubmit,
}) => {
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (bill) {
      const remaining = Math.max(0, Number(bill.amount) - Number(bill.amount_paid || 0));
      setAmount(String(remaining));
      setTransactionRef('');
      setError(null);
    }
  }, [bill]);

  if (!isOpen || !bill) return null;

  const totalBill = Number(bill.amount || 0);
  const alreadyPaid = Number(bill.amount_paid || 0);
  const remainingBalance = Math.max(0, totalBill - alreadyPaid);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payNum = parseFloat(amount);
    if (isNaN(payNum) || payNum <= 0) {
      setError('Please enter a valid payment amount.');
      return;
    }
    if (payNum > remainingBalance) {
      setError(`Payment cannot exceed outstanding bill balance of ${formatINR(remainingBalance)}.`);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        billId: bill.id,
        amountPaid: payNum,
        paymentMethod,
        transactionRef: transactionRef.trim() || `UTL-PAY-${Date.now().toString().slice(-6)}`,
        notes: notes.trim(),
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to record utility payment.');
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
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white capitalize">
              {isLandlord ? 'Record Utility Receipt' : 'Record Utility Payment'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {bill.utility_type} &bull; {bill.billing_period}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/50">
            {error}
          </div>
        )}

        <div className="mb-4 p-3.5 bg-slate-50 dark:bg-navy-850 rounded-xl border border-slate-200 dark:border-navy-800 text-xs space-y-1">
          <div className="flex justify-between text-slate-500 dark:text-slate-400">
            <span>Provider:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{bill.provider_name || 'Standard Utility'}</span>
          </div>
          <div className="flex justify-between text-slate-500 dark:text-slate-400">
            <span>Total Bill:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{formatINR(totalBill)}</span>
          </div>
          <div className="flex justify-between text-slate-500 dark:text-slate-400">
            <span>Previously Paid:</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{formatINR(alreadyPaid)}</span>
          </div>
          <div className="flex justify-between text-slate-500 dark:text-slate-400">
            <span>Due Date:</span>
            <span className="text-slate-800 dark:text-slate-200">{formatDateIN(bill.due_date)}</span>
          </div>
          <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-navy-700">
            <span>Outstanding Balance:</span>
            <span className="text-teal-600 dark:text-teal-400">{formatINR(remainingBalance)}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Amount to Pay (₹) *
              </label>
              <input
                type="number"
                required
                min="1"
                max={remainingBalance}
                step="10"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={`Max ${formatINR(remainingBalance)}`}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Payment Method *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              >
                <option value="UPI">UPI</option>
                <option value="NetBanking">NetBanking / NEFT</option>
                <option value="Credit/Debit Card">Credit/Debit Card</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Transaction UTR / Reference
            </label>
            <input
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="e.g. UPI-129481928"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Paid online via Google Pay"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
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
              disabled={isSubmitting || remainingBalance <= 0}
              className="px-5 py-2.5 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isLandlord ? 'Record Receipt' : 'Submit Payment'}</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
