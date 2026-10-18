import React from 'react';
import { 
  X, 
  Receipt, 
  Download, 
  Printer, 
  CheckCircle2, 
  FileText,
  AlertCircle
} from 'lucide-react';
import type { RentRecord, RentalDocument } from '../types';
import { formatINR } from '../services/tenantService';

interface DocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentData?: RentalDocument | null;
  receiptData?: RentRecord | null;
}

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  isOpen,
  onClose,
  documentData,
  receiptData
}) => {
  if (!isOpen) return null;

  const isReceipt = !!receiptData;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const filename = isReceipt 
      ? `RentReceipt_${receiptData?.receiptId || 'Record'}.txt`
      : `${documentData?.name || 'Document'}.txt`;
    
    const content = isReceipt
      ? `=======================================================
RENTSHIELD OFFICIAL APPLICATION PAYMENT RECEIPT
=======================================================
Receipt Number:       ${receiptData?.receiptId}
Billing Cycle:        ${receiptData?.month}
Payment Date:         ${receiptData?.paymentDate || 'Recorded on File'}
Payment Method:       ${receiptData?.paymentMethod}
Transaction Ref:      ${receiptData?.transactionRef || 'MANUAL-ENTRY'}

PROPERTY & TENANCY DETAILS
-------------------------------------------------------
Property:             ${receiptData?.propertyName || 'Property'}
Unit:                 ${receiptData?.unitNumber || 'Whole Unit'}
Address:              ${receiptData?.address || 'On File'}

PARTIES
-------------------------------------------------------
Tenant:               ${receiptData?.tenantName || 'Tenant'} (${receiptData?.tenantEmail || 'N/A'})
Landlord / Owner:     ${receiptData?.landlordName || 'Landlord'} (${receiptData?.landlordEmail || 'N/A'})
Recorded By:          ${receiptData?.recordedBy || 'Authorized Party'}

PAYMENT BREAKDOWN
-------------------------------------------------------
Base Rent:            INR ${receiptData?.rentAmount?.toLocaleString('en-IN')}
Utility Amount:       INR ${(receiptData?.utilityAmount || 0).toLocaleString('en-IN')}
Total Amount Paid:    INR ${receiptData?.total?.toLocaleString('en-IN')}
Status:               ${receiptData?.status}

LEGAL DISCLAIMER
-------------------------------------------------------
This receipt is an electronic record of a payment transaction
recorded on the RentShield platform. It does not constitute
independent bank settlement or escrow certification.
=======================================================`
      : `RentShield Rental Management Platform Document
Name: ${documentData?.name}
Category: ${documentData?.category}
Uploaded: ${documentData?.uploadDate}
File Size: ${documentData?.fileSize}`;

    const element = document.createElement('a');
    const file = new Blob([content], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
      <div 
        className="relative w-full max-w-2xl bg-white dark:bg-navy-900 rounded-3xl shadow-elevated border border-slate-200 dark:border-navy-800 overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Top Bar */}
        <div className="bg-navy-900 text-white px-5 py-4 flex items-center justify-between border-b border-navy-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
              {isReceipt ? <Receipt className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
            </div>
            <div>
              <span className="text-sm font-bold text-white block">
                {isReceipt ? 'RentShield Official Payment Receipt' : 'Document Vault Inspector'}
              </span>
              <span className="text-[11px] text-slate-400">
                {isReceipt ? `Receipt #${receiptData?.receiptId}` : documentData?.name}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors"
              title="Print receipt"
            >
              <Printer className="w-3.5 h-3.5 text-slate-300" />
              <span className="hidden sm:inline">Print</span>
            </button>
            <button
              onClick={handleDownload}
              className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-xs font-bold text-white flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Document Printable Body */}
        <div className="p-4 sm:p-8 overflow-y-auto bg-slate-50/50 dark:bg-navy-950 flex-1">
          
          <div className="max-w-xl mx-auto bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-6 sm:p-8 shadow-sm">
            
            {/* Receipt / Slip Header */}
            <div className="flex justify-between items-start pb-5 border-b border-slate-200 dark:border-navy-800 mb-6">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xl font-black tracking-tight text-navy-950 dark:text-white">
                    Rent<span className="text-teal-600 dark:text-teal-400">Shield</span>
                  </span>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 rounded-md">
                    Application Record
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Electronic Tenancy Payment Slip &bull; Verified Entry
                </p>
              </div>

              <div className="text-right">
                <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200 block">
                  {isReceipt ? receiptData?.receiptId : documentData?.id}
                </span>
                <span className="text-[11px] text-slate-400">
                  {isReceipt ? (receiptData?.paymentDate || 'On Record') : documentData?.uploadDate}
                </span>
              </div>
            </div>

            {/* If Receipt View */}
            {isReceipt ? (
              <div className="space-y-6">
                
                {/* Property & Tenant Meta */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-navy-850 p-4 rounded-xl border border-slate-100 dark:border-navy-800">
                  <div>
                    <span className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider block mb-0.5">
                      Tenant
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white text-sm block">
                      {receiptData?.tenantName || 'Tenant'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {receiptData?.tenantEmail || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider block mb-0.5">
                      Landlord / Property
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white text-sm block">
                      {receiptData?.landlordName || 'Landlord'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      {receiptData?.propertyName} {receiptData?.unitNumber ? `(${receiptData.unitNumber})` : ''}
                    </span>
                    {receiptData?.address && (
                      <span className="text-[10px] text-slate-400 block truncate">
                        {receiptData.address}
                      </span>
                    )}
                  </div>
                </div>

                {/* Line Items */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                    Payment Breakdown &bull; {receiptData?.month}
                  </h4>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-navy-800 text-slate-500 dark:text-slate-400 pb-1.5">
                        <th className="text-left py-1.5 font-semibold">Item Description</th>
                        <th className="text-right py-1.5 font-semibold">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                      <tr>
                        <td className="py-2.5 text-slate-700 dark:text-slate-300">
                          Monthly Tenancy Rent ({receiptData?.month})
                        </td>
                        <td className="py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          {formatINR(receiptData?.rentAmount || 0)}
                        </td>
                      </tr>
                      {(receiptData?.utilityAmount || 0) > 0 && (
                        <tr>
                          <td className="py-2.5 text-slate-700 dark:text-slate-300">
                            Reconciled Utility Invoices
                          </td>
                          <td className="py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-white">
                            {formatINR(receiptData?.utilityAmount || 0)}
                          </td>
                        </tr>
                      )}
                      <tr className="border-t-2 border-slate-800 dark:border-teal-500">
                        <td className="py-3 font-bold text-slate-900 dark:text-white text-sm">
                          Total Amount Recorded
                        </td>
                        <td className="py-3 text-right font-mono font-extrabold text-teal-600 dark:text-teal-400 text-base">
                          {formatINR(receiptData?.total || 0)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Transaction Metadata Box */}
                <div className="bg-slate-50 dark:bg-navy-850 border border-slate-200 dark:border-navy-800 rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Payment Method</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {receiptData?.paymentMethod || 'Manual Record'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Transaction Reference</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      {receiptData?.transactionRef || 'N/A'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Attribution</span>
                    <span className="text-slate-700 dark:text-slate-300">
                      {receiptData?.recordedBy || 'Recorded by Landlord'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Status</span>
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{receiptData?.status || 'Paid'}</span>
                    </span>
                  </div>
                </div>

                {/* Legal Notice */}
                <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 rounded-xl p-3 text-[11px] text-amber-900 dark:text-amber-200/90 leading-relaxed flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                  <p>
                    <strong className="font-semibold">Notice:</strong> This receipt is an application record of a rental transaction recorded on the RentShield platform. It does not constitute independent proof of bank settlement, bank clearance, or escrow certification.
                  </p>
                </div>

              </div>
            ) : (
              /* Document Vault Item Preview */
              <div className="space-y-6 text-xs">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                    {documentData?.name}
                  </h4>
                  <p className="text-slate-500 dark:text-slate-400">
                    Category: {documentData?.category} &bull; Size: {documentData?.fileSize} &bull; Uploaded: {documentData?.uploadDate}
                  </p>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-navy-850 rounded-xl border border-slate-200 dark:border-navy-800 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Signatories:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {documentData?.parties?.join(' & ') || 'Authorized Parties'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Storage Protection:</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> PostgreSQL RLS Protected
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="mt-8 pt-4 border-t border-slate-100 dark:border-navy-800 text-[10px] text-slate-400 text-center">
              RentShield Platform Record &bull; Stored with PostgreSQL Row Level Security
            </div>

          </div>

        </div>

        {/* Modal Actions */}
        <div className="bg-white dark:bg-navy-900 p-4 border-t border-slate-200 dark:border-navy-800 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Format: Printable Slip
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors"
          >
            Close Viewer
          </button>
        </div>

      </div>
    </div>
  );
};
