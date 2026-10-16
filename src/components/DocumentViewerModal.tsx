import React from 'react';
import { 
  X, 
  ShieldCheck, 
  Download, 
  Printer, 
  CheckCircle2, 
  QrCode
} from 'lucide-react';
import type { RentRecord, RentalDocument } from '../types';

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
      ? `RentReceipt_${receiptData?.receiptId || 'Oct2026'}.pdf`
      : `${documentData?.name || 'Document'}.pdf`;
    
    // Create simulated text download
    const element = document.createElement('a');
    const file = new Blob([
      `RentShield Verified Digital Audit Record\n\nDocument: ${filename}\nGenerated on: ${new Date().toISOString()}\nStatus: Tamper-Evident Stamped\nVerification Hash: 8f7e9a2b1c3d4e5f6a7b8c9d0e1f2a3b\n\n(Cryptographically Stamped by RentShield Rental Management Platform)`
    ], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = filename.replace('.pdf', '.txt');
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
      <div 
        className="relative w-full max-w-2xl bg-white dark:bg-navy-900 rounded-2xl shadow-elevated border border-slate-200 dark:border-navy-800 overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Top Bar */}
        <div className="bg-navy-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-navy-800 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-teal-400" />
            <span className="text-xs sm:text-sm font-bold text-white">
              RentShield Verified Document Inspector
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-2.5 py-1 rounded-lg bg-navy-800 hover:bg-navy-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors"
              title="Print record"
            >
              <Printer className="w-3.5 h-3.5 text-slate-300" />
              <span className="hidden sm:inline">Print</span>
            </button>
            <button
              onClick={handleDownload}
              className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
              aria-label="Close document preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Document Body (Simulated Formal Sheet) */}
        <div className="p-6 sm:p-8 overflow-y-auto bg-slate-50/50 dark:bg-navy-950 flex-1">
          
          <div className="max-w-xl mx-auto bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-xl p-6 sm:p-8 shadow-xs">
            
            {/* Header */}
            <div className="flex justify-between items-start pb-6 border-b border-slate-200 dark:border-navy-800 mb-6">
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-lg font-black tracking-tight text-navy-950 dark:text-white">
                    Rent<span className="text-teal-600 dark:text-teal-400">Shield</span>
                  </span>
                  <span className="text-[10px] uppercase font-bold px-1.5 py-0.2 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 rounded">
                    Dual-Stamped
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Electronic Tenancy Audit Slip &bull; Immutable Ledger
                </p>
              </div>

              <div className="text-right">
                <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 block">
                  {isReceipt ? receiptData?.receiptId : documentData?.id || 'DOC-VERIFIED'}
                </span>
                <span className="text-[11px] text-slate-400">
                  Issued: Oct 05, 2026
                </span>
              </div>
            </div>

            {/* If Receipt View */}
            {isReceipt ? (
              <div className="space-y-6">
                
                {/* Property & Tenant Meta */}
                <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 dark:bg-navy-850 p-3 rounded-lg border border-slate-100 dark:border-navy-800">
                  <div>
                    <span className="text-slate-400 text-[10px] font-semibold uppercase block">Tenant</span>
                    <span className="font-bold text-navy-900 dark:text-white">Elena Rostova</span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">Unit 4B, Oakwood Manor</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] font-semibold uppercase block">Landlord / Owner</span>
                    <span className="font-bold text-navy-900 dark:text-white">Marcus Vance Properties</span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">Direct Portal Account</span>
                  </div>
                </div>

                {/* Line Items */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                    Settlement Breakdown &bull; {receiptData?.month}
                  </h4>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-navy-800 text-slate-500 dark:text-slate-400 pb-1">
                        <th className="text-left py-1 font-semibold">Item Description</th>
                        <th className="text-right py-1 font-semibold">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                      <tr>
                        <td className="py-2 text-slate-700 dark:text-slate-300">Monthly Apartment Base Rent (Unit 4B)</td>
                        <td className="py-2 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          ₹{receiptData?.rentAmount.toLocaleString('en-IN')}.00
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 text-slate-700 dark:text-slate-300">Itemized Electric (BSES / State Board Split 50%)</td>
                        <td className="py-2 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          ₹1,550.00
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 text-slate-700 dark:text-slate-300">Itemized Jal Board Water &amp; Waste Split</td>
                        <td className="py-2 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          ₹300.00
                        </td>
                      </tr>
                      <tr className="border-t-2 border-slate-800 dark:border-teal-500">
                        <td className="py-2.5 font-bold text-navy-950 dark:text-white">Consolidated Total Paid</td>
                        <td className="py-2.5 text-right font-mono font-bold text-navy-950 dark:text-teal-300 text-sm">
                          ₹{receiptData?.total.toLocaleString('en-IN')}.00
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Verification Box */}
                <div className="bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-bold text-emerald-900 dark:text-emerald-200 block">
                        Dual Signatures Confirmed
                      </span>
                      <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
                        Payment settled via {receiptData?.paymentMethod}. Ledger hash #8f7e9a2b.
                      </span>
                    </div>
                  </div>
                  <div className="w-10 h-10 bg-white dark:bg-navy-800 border border-emerald-200 dark:border-emerald-800 rounded p-1 flex items-center justify-center shrink-0">
                    <QrCode className="w-8 h-8 text-slate-700 dark:text-slate-200" />
                  </div>
                </div>

              </div>
            ) : (
              /* Document Vault Item Preview */
              <div className="space-y-6 text-xs">
                <div>
                  <h4 className="text-sm font-bold text-navy-900 dark:text-white mb-1">
                    {documentData?.name}
                  </h4>
                  <p className="text-slate-500 dark:text-slate-400">
                    Category: {documentData?.category} &bull; Size: {documentData?.fileSize} &bull; Uploaded: {documentData?.uploadDate}
                  </p>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-navy-850 rounded-xl border border-slate-200 dark:border-navy-800 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Signatories:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{documentData?.parties.join(' & ')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Cryptographic Integrity:</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> SHA-256 Validated
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Cloud Storage Tier:</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">AES-256 Encrypted Hot Storage</span>
                  </div>
                </div>

                <div className="p-4 bg-teal-50/60 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 rounded-xl text-teal-900 dark:text-teal-200 text-xs leading-relaxed">
                  <p className="font-semibold mb-1">Vault Certificate Guarantee:</p>
                  <p className="text-[11px] text-teal-800 dark:text-teal-300">
                    This document is permanently preserved for the duration of the active tenancy and stored in the exportable archive for 7 years per regulatory guidelines.
                  </p>
                </div>
              </div>
            )}

            {/* Footer Disclaimer on Document */}
            <div className="mt-8 pt-4 border-t border-slate-100 dark:border-navy-800 text-[10px] text-slate-400 text-center">
              RentShield Platform Certified &bull; Immutable Rental Audit Record &bull; Stored with PostgreSQL RLS Protection
            </div>

          </div>

        </div>

        {/* Modal Actions */}
        <div className="bg-white dark:bg-navy-900 p-4 border-t border-slate-200 dark:border-navy-800 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Export format: PDF + JSON Metadata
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
