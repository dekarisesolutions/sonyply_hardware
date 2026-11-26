import React, { useState, useEffect } from 'react';
import { X, MessageCircle, Download, ExternalLink, Info } from 'lucide-react';
import { buildWhatsAppMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { formatCurrencyExact } from '../utils/formatters';

export default function WhatsAppShareModal({ open, invoice, onClose, onDownloadPdf }) {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (open && invoice) {
      setPhone(invoice.customerMobile || '');
      setMessage(buildWhatsAppMessage(invoice));
    }
  }, [open, invoice]);

  if (!open || !invoice) return null;

  const waUrl = buildWhatsAppUrl(phone, message);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-emerald-600 text-white">
          <div className="flex items-center gap-2.5">
            <MessageCircle className="w-5 h-5" />
            <div>
              <h3 className="font-bold text-base">Share Bill on WhatsApp</h3>
              <p className="text-xs text-emerald-100">
                Invoice {invoice.invoiceNumber} • {formatCurrencyExact(invoice.grandTotal)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-navy-900">
            <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <p>
              <strong>Important:</strong> WhatsApp web links (<code>wa.me</code>) send prefilled text
              automatically, but browsers cannot auto-attach files. Click{' '}
              <strong>Download Invoice PDF</strong> below, then attach the PDF manually inside the
              WhatsApp chat.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Customer WhatsApp Number (10 digits or with country code)
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 9000000001 (DEMO)"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Prefilled Message Preview (Editable)
            </label>
            <textarea
              rows={7}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onDownloadPdf?.(invoice)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold bg-white border border-navy-200 text-navy-900 hover:bg-navy-50"
          >
            <Download className="w-4 h-4" />
            1. Download PDF
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-200/70"
            >
              Close
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
            >
              2. Open WhatsApp
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
