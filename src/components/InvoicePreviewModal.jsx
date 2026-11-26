import React, { useRef, useState } from 'react';
import { X, Printer, Download, MessageCircle } from 'lucide-react';
import { BUSINESS_INFO } from '../data/businessInfo';
import { formatCurrencyExact, formatDate, getPaymentStatus } from '../utils/formatters';
import { downloadInvoicePdfFromElement, downloadInvoicePdfProgrammatic } from '../utils/exporters';
import { useStore } from '../context/StoreContext';

const PAPER_FORMATS = [
  { id: 'thermal80', label: 'Thermal 80mm' },
  { id: 'thermal58', label: 'Thermal 58mm' },
  { id: 'a4', label: 'A4 Invoice' },
];

export default function InvoicePreviewModal({ open, invoice, onClose, onShareWhatsApp }) {
  const printRef = useRef(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [paperFormat, setPaperFormat] = useState('thermal80');
  const { notify } = useStore();

  if (!open || !invoice) return null;

  const status = getPaymentStatus(invoice);
  const halfGst = (Number(invoice.gstAmount) || 0) / 2;
  const isThermal = paperFormat === 'thermal80' || paperFormat === 'thermal58';
  const totalItemsQty = (invoice.items || []).reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0
  );

  const handleDownloadPdf = async () => {
    try {
      setGeneratingPdf(true);
      await downloadInvoicePdfFromElement(
        printRef.current,
        invoice.invoiceNumber,
        paperFormat
      );
      notify(`Downloaded ${invoice.invoiceNumber} (${paperFormat}) PDF`);
    } catch {
      downloadInvoicePdfProgrammatic(invoice);
      notify(`Downloaded ${invoice.invoiceNumber}.pdf`);
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto">
      {/* Dynamic print page rule matching selected thermal/A4 paper size */}
      <style>{`
        @media print {
          @page {
            size: ${
              paperFormat === 'thermal58'
                ? '58mm auto'
                : paperFormat === 'thermal80'
                ? '80mm auto'
                : 'A4 portrait'
            };
            margin: ${isThermal ? '2mm' : '8mm'};
          }
        }
      `}</style>

      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3.5 bg-navy-900 text-white shrink-0">
          <div>
            <h3 className="font-bold text-sm sm:text-base">
              Bill Print Preview — {invoice.invoiceNumber}
            </h3>
            <p className="text-[11px] sm:text-xs text-sky-200">
              Thermal receipt ready (80mm / 58mm) or A4 Invoice
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Format Switcher */}
            <div className="inline-flex rounded-lg bg-navy-800 p-0.5 border border-white/10">
              {PAPER_FORMATS.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setPaperFormat(fmt.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    paperFormat === fmt.id
                      ? 'bg-sky-500 text-white shadow-xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={generatingPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brandOrange-500 hover:bg-brandOrange-600 text-white disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {generatingPdf ? 'Rendering...' : 'Download PDF'}
            </button>
            {onShareWhatsApp && (
              <button
                type="button"
                onClick={() => onShareWhatsApp(invoice)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Preview Area */}
        <div className="overflow-y-auto p-4 sm:p-6 bg-slate-200/80 flex-1 flex justify-center items-start">
          {isThermal ? (
            /* ================= THERMAL POS RECEIPT (80mm / 58mm) ================= */
            <div
              id="printable-invoice"
              ref={printRef}
              style={{ width: paperFormat === 'thermal58' ? '230px' : '310px' }}
              className={`bg-white text-black shadow-md border border-slate-300 shrink-0 ${
                paperFormat === 'thermal58' ? 'px-2.5 py-3 text-[10px]' : 'px-3.5 py-4 text-[11px]'
              } leading-snug font-mono`}
            >
              {/* Store Header */}
              <div className="text-center space-y-1">
                <div className="inline-block border border-black px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase">
                  DEMO THERMAL RECEIPT
                </div>
                <h1
                  className={`${
                    paperFormat === 'thermal58' ? 'text-sm' : 'text-base'
                  } font-extrabold tracking-tight uppercase pt-0.5`}
                >
                  {BUSINESS_INFO.name}
                </h1>
                <p className="text-[9px] leading-tight font-sans text-black/90">
                  {BUSINESS_INFO.hindiDescription}
                </p>
                <p className="text-[10px] leading-tight pt-0.5">{BUSINESS_INFO.fullAddress}</p>
                <p className="text-[9px]">Ph: {BUSINESS_INFO.demoPhone}</p>
                <p className="text-[9px]">GSTIN: {BUSINESS_INFO.demoGstin}</p>
              </div>

              <div className="border-t border-dashed border-black my-2" />

              {/* Invoice & Customer Meta */}
              <div className="space-y-0.5 text-[10px]">
                <div className="flex justify-between gap-2">
                  <span>Bill No:</span>
                  <span className="font-bold">{invoice.invoiceNumber}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Date:</span>
                  <span>{formatDate(invoice.date)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Pay Mode:</span>
                  <span className="font-bold">
                    {invoice.paymentMethod} ({status.toUpperCase()})
                  </span>
                </div>
                <div className="pt-1">
                  <div>
                    Customer: <span className="font-bold">{invoice.customerName}</span>
                  </div>
                  <div>Mob: {invoice.customerMobile || 'Walk-in'}</div>
                </div>
              </div>

              <div className="border-t border-dashed border-black my-2" />

              {/* Items Header */}
              <div className="grid grid-cols-12 font-bold border-b border-dashed border-black pb-1 text-[10px]">
                <div className="col-span-6">ITEM</div>
                <div className="col-span-2 text-right">QTY</div>
                <div className="col-span-4 text-right">AMT</div>
              </div>

              {/* Items List */}
              <div className="divide-y divide-dotted divide-slate-400">
                {(invoice.items || []).map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} className="py-1.5">
                    <div className="font-bold text-[10.5px] leading-tight">
                      {idx + 1}. {item.name}
                    </div>
                    <div className="grid grid-cols-12 items-center text-[10px] mt-0.5">
                      <div className="col-span-6 text-[9.5px]">
                        @{formatCurrencyExact(item.rate)}/{item.unit}
                      </div>
                      <div className="col-span-2 text-right font-semibold">{item.quantity}</div>
                      <div className="col-span-4 text-right font-bold">
                        {formatCurrencyExact(item.total)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-dashed border-black my-2" />

              {/* Summary & Totals */}
              <div className="space-y-1 text-[10.5px]">
                <div className="flex justify-between">
                  <span>
                    Items ({(invoice.items || []).length}) / Qty ({totalItemsQty})
                  </span>
                  <span>{formatCurrencyExact(invoice.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>
                    Discount (
                    {invoice.discountType === 'percent'
                      ? `${invoice.discountValue || 0}%`
                      : 'Fixed'}
                    )
                  </span>
                  <span>- {formatCurrencyExact(invoice.discountAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST ({invoice.gstRate || 0}%)</span>
                  <span>{formatCurrencyExact(invoice.gstAmount)}</span>
                </div>
                {Number(invoice.gstRate) > 0 && (
                  <div className="flex justify-between text-[9px]">
                    <span>
                      CGST {invoice.gstRate / 2}% + SGST {invoice.gstRate / 2}%
                    </span>
                    <span>
                      {formatCurrencyExact(halfGst)} + {formatCurrencyExact(halfGst)}
                    </span>
                  </div>
                )}

                <div className="border-t-2 border-b-2 border-dashed border-black py-1.5 my-1.5 flex justify-between items-center text-xs font-extrabold">
                  <span>GRAND TOTAL</span>
                  <span>{formatCurrencyExact(invoice.grandTotal)}</span>
                </div>

                <div className="flex justify-between font-semibold">
                  <span>Paid Amount:</span>
                  <span>{formatCurrencyExact(invoice.paidAmount)}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>Balance Due:</span>
                  <span>{formatCurrencyExact(invoice.dueAmount)}</span>
                </div>
              </div>

              {invoice.notes && (
                <div className="mt-2 pt-1.5 border-t border-dashed border-black text-[9.5px]">
                  Note: {invoice.notes}
                </div>
              )}

              <div className="border-t border-dashed border-black my-2.5" />

              {/* Footer */}
              <div className="text-center space-y-1 text-[9.5px]">
                <p className="font-bold">Thank You! Visit Again</p>
                <p className="text-[8.5px]">
                  DEMO BILL — Fictional prices &amp; tax values for demo presentation only.
                </p>
                <p className="text-[9px] pt-1">*** {BUSINESS_INFO.name} ***</p>
              </div>
            </div>
          ) : (
            /* ================= A4 FULL INVOICE ================= */
            <div
              id="printable-invoice"
              ref={printRef}
              className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 max-w-2xl w-full text-slate-800"
            >
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-navy-900">
                <div className="space-y-1 max-w-md">
                  <div className="inline-flex items-center gap-2">
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-orange-100 text-brandOrange-700 rounded">
                      DEMO INVOICE
                    </span>
                  </div>
                  <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">
                    {BUSINESS_INFO.name}
                  </h1>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {BUSINESS_INFO.hindiDescription}
                  </p>
                  <p className="text-xs text-slate-700 font-medium pt-1">
                    {BUSINESS_INFO.fullAddress}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Contact: {BUSINESS_INFO.demoPhone} | GSTIN: {BUSINESS_INFO.demoGstin}
                  </p>
                </div>

                <div className="sm:text-right shrink-0 bg-navy-50 px-4 py-3 rounded-xl border border-navy-100">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-navy-600">
                    Tax / Retail Invoice
                  </div>
                  <div className="text-lg font-extrabold text-navy-900 mt-0.5">
                    {invoice.invoiceNumber}
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    Date: <span className="font-semibold">{formatDate(invoice.date)}</span>
                  </div>
                  <div className="mt-2">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        status === 'Paid'
                          ? 'bg-emerald-100 text-emerald-700'
                          : status === 'Partial'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {status.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Customer Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-slate-200 text-xs">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Bill To
                  </div>
                  <div className="text-sm font-bold text-navy-900 mt-0.5">
                    {invoice.customerName}
                  </div>
                  <div className="text-slate-600 mt-0.5">
                    Mobile: {invoice.customerMobile || 'Walk-in Customer'}
                  </div>
                </div>
                <div className="sm:text-right">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Payment Details
                  </div>
                  <div className="text-slate-700 mt-0.5">
                    Method: <span className="font-semibold">{invoice.paymentMethod}</span>
                  </div>
                  {invoice.notes && (
                    <div className="text-slate-500 mt-0.5">Note: {invoice.notes}</div>
                  )}
                </div>
              </div>

              {/* Items Table */}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-navy-900 text-white">
                      <th className="py-2.5 px-3 rounded-tl-lg font-semibold">#</th>
                      <th className="py-2.5 px-3 font-semibold">Product Description</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Qty</th>
                      <th className="py-2.5 px-3 font-semibold">Unit</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Rate</th>
                      <th className="py-2.5 px-3 rounded-tr-lg font-semibold text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(invoice.items || []).map((item, idx) => (
                      <tr key={`${item.productId}-${idx}`} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">
                          {item.name}
                          {item.sku && (
                            <span className="block text-[10px] font-normal text-slate-400">
                              SKU: {item.sku}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-medium">{item.quantity}</td>
                        <td className="py-2.5 px-3 text-slate-600">{item.unit}</td>
                        <td className="py-2.5 px-3 text-right">
                          {formatCurrencyExact(item.rate)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-navy-900">
                          {formatCurrencyExact(item.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="mt-6 flex flex-col sm:flex-row justify-between gap-4 items-start">
                <div className="text-[11px] text-slate-500 max-w-xs space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <p className="font-semibold text-slate-700">Terms &amp; Demo Notice</p>
                  <p>
                    This invoice is generated by the SONY PLY &amp; HARDWARE Interactive Demo.
                    Prices and tax figures are sample demo values.
                  </p>
                </div>

                <div className="w-full sm:w-64 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-medium">{formatCurrencyExact(invoice.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>
                      Discount (
                      {invoice.discountType === 'percent'
                        ? `${invoice.discountValue || 0}%`
                        : 'Fixed'}
                      )
                    </span>
                    <span className="font-medium text-emerald-700">
                      - {formatCurrencyExact(invoice.discountAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>GST ({invoice.gstRate || 0}%)</span>
                    <span className="font-medium">{formatCurrencyExact(invoice.gstAmount)}</span>
                  </div>
                  {Number(invoice.gstRate) > 0 && (
                    <div className="flex justify-between text-[11px] text-slate-400 pl-2">
                      <span>CGST ({invoice.gstRate / 2}%) + SGST ({invoice.gstRate / 2}%)</span>
                      <span>
                        {formatCurrencyExact(halfGst)} + {formatCurrencyExact(halfGst)}
                      </span>
                    </div>
                  )}
                  <div className="pt-2 border-t-2 border-navy-900 flex justify-between text-sm font-extrabold text-navy-900">
                    <span>Grand Total</span>
                    <span>{formatCurrencyExact(invoice.grandTotal)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Paid Amount</span>
                    <span>{formatCurrencyExact(invoice.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between text-brandOrange-600 font-bold">
                    <span>Due Balance</span>
                    <span>{formatCurrencyExact(invoice.dueAmount)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-400">
                <span>Thank you for your business!</span>
                <span className="font-semibold text-navy-900">
                  Authorized Signatory (DEMO)
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
