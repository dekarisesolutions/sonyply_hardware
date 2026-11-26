import React, { useState, useMemo } from 'react';
import {
  Search,
  Eye,
  Printer,
  MessageCircle,
  Trash2,
  Edit3,
  FileSpreadsheet,
  IndianRupee,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PAYMENT_METHODS } from '../data/businessInfo';
import { formatCurrencyExact, formatDate, getPaymentStatus } from '../utils/formatters';
import { exportBillsToExcel } from '../utils/exporters';
import ConfirmDialog from '../components/ConfirmDialog';

export default function BillHistoryPage({
  onPreviewInvoice,
  onShareWhatsApp,
  onEditInvoice,
}) {
  const { invoices, deleteInvoice, recordInvoicePayment, notify } = useStore();

  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [paymentTarget, setPaymentTarget] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Cash');

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...invoices]
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .filter((inv) => {
        const matchesSearch =
          !q ||
          (inv.invoiceNumber || '').toLowerCase().includes(q) ||
          (inv.customerName || '').toLowerCase().includes(q) ||
          (inv.customerMobile || '').toLowerCase().includes(q);
        const matchesFrom = !dateFrom || (inv.date && inv.date >= dateFrom);
        const matchesTo = !dateTo || (inv.date && inv.date <= dateTo);
        const status = getPaymentStatus(inv);
        const matchesStatus = statusFilter === 'All' || status === statusFilter;
        return matchesSearch && matchesFrom && matchesTo && matchesStatus;
      });
  }, [invoices, search, dateFrom, dateTo, statusFilter]);

  const summary = useMemo(() => {
    return filteredInvoices.reduce(
      (acc, inv) => {
        acc.total += Number(inv.grandTotal) || 0;
        acc.paid += Number(inv.paidAmount) || 0;
        acc.due += Number(inv.dueAmount) || 0;
        return acc;
      },
      { total: 0, paid: 0, due: 0 }
    );
  }, [filteredInvoices]);

  const openPaymentModal = (inv) => {
    setPaymentTarget(inv);
    setPayAmount(String(inv.dueAmount));
    setPayMethod(inv.paymentMethod || 'Cash');
  };

  const handleRecordPayment = (e) => {
    e.preventDefault();
    if (!paymentTarget) return;
    const ok = recordInvoicePayment(paymentTarget.id, payAmount, payMethod);
    if (ok) {
      setPaymentTarget(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Filtered Invoices</p>
          <p className="text-2xl font-extrabold text-navy-900 mt-1">
            {filteredInvoices.length} Bills
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Total Billed: {formatCurrencyExact(summary.total)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Collected</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">
            {formatCurrencyExact(summary.paid)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Cash, UPI &amp; Bank payments</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Outstanding Due</p>
          <p className="text-2xl font-extrabold text-brandOrange-600 mt-1">
            {formatCurrencyExact(summary.due)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Pending customer balances</p>
        </div>
      </div>

      {/* Filters & Export */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice #, customer name, or mobile..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
              aria-label="Filter from date"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
              aria-label="Filter to date"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="All">All Status</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial</option>
            <option value="Unpaid">Unpaid</option>
          </select>

          {(search || dateFrom || dateTo || statusFilter !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDateFrom('');
                setDateTo('');
                setStatusFilter('All');
              }}
              className="text-xs font-semibold text-sky-700 hover:underline px-2"
            >
              Clear Filters
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            exportBillsToExcel(filteredInvoices);
            notify('Exported bills to Excel.');
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-navy-900 shrink-0"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          Export Bills (Excel)
        </button>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-navy-900 text-white">
                <th className="py-3 px-4 font-semibold">Invoice #</th>
                <th className="py-3 px-3 font-semibold">Date</th>
                <th className="py-3 px-3 font-semibold">Customer</th>
                <th className="py-3 px-3 font-semibold">Items</th>
                <th className="py-3 px-3 font-semibold text-right">Total</th>
                <th className="py-3 px-3 font-semibold text-right">Paid / Due</th>
                <th className="py-3 px-3 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No invoices found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const status = getPaymentStatus(inv);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-bold text-navy-900">
                        {inv.invoiceNumber}
                        {inv.isDemo && (
                          <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                            DEMO
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {formatDate(inv.date)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800">{inv.customerName}</div>
                        <div className="text-xs text-slate-400">
                          {inv.customerMobile || 'Walk-in'} • {inv.paymentMethod}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">
                        {(inv.items || []).length} item(s)
                      </td>
                      <td className="py-3 px-3 text-right font-extrabold text-navy-900 whitespace-nowrap">
                        {formatCurrencyExact(inv.grandTotal)}
                      </td>
                      <td className="py-3 px-3 text-right text-xs whitespace-nowrap">
                        <div className="text-emerald-700 font-semibold">
                          Paid: {formatCurrencyExact(inv.paidAmount)}
                        </div>
                        {Number(inv.dueAmount) > 0 && (
                          <div className="text-brandOrange-600 font-bold">
                            Due: {formatCurrencyExact(inv.dueAmount)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            status === 'Paid'
                              ? 'bg-emerald-100 text-emerald-700'
                              : status === 'Partial'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onPreviewInvoice(inv)}
                            className="p-1.5 rounded-lg text-navy-700 hover:bg-navy-50"
                            title="View / Print / PDF"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPreviewInvoice(inv)}
                            className="p-1.5 rounded-lg text-sky-700 hover:bg-sky-50"
                            title="Reprint / Download PDF"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onShareWhatsApp(inv)}
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                            title="Share on WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </button>
                          {Number(inv.dueAmount) > 0 && (
                            <button
                              type="button"
                              onClick={() => openPaymentModal(inv)}
                              className="p-1.5 rounded-lg text-brandOrange-600 hover:bg-orange-50"
                              title="Record Due Payment"
                            >
                              <IndianRupee className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditInvoice(inv)}
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                            title="Edit Invoice"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(inv)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                            title="Delete Invoice & Restore Stock"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile/Tablet Card List */}
        <div className="lg:hidden divide-y divide-slate-200">
          {filteredInvoices.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">No invoices found.</div>
          ) : (
            filteredInvoices.map((inv) => {
              const status = getPaymentStatus(inv);
              return (
                <div key={inv.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-navy-900 text-sm">
                        {inv.invoiceNumber}
                      </div>
                      <div className="text-xs text-slate-600 font-medium">
                        {inv.customerName} • {formatDate(inv.date)}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        status === 'Paid'
                          ? 'bg-emerald-100 text-emerald-700'
                          : status === 'Partial'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl">
                    <div>
                      <span className="text-slate-400 block">Total</span>
                      <span className="font-bold text-navy-900">
                        {formatCurrencyExact(inv.grandTotal)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Paid</span>
                      <span className="font-bold text-emerald-700">
                        {formatCurrencyExact(inv.paidAmount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Due</span>
                      <span className="font-bold text-brandOrange-600">
                        {formatCurrencyExact(inv.dueAmount)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPreviewInvoice(inv)}
                      className="px-2.5 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold"
                    >
                      View / PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => onShareWhatsApp(inv)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      WhatsApp
                    </button>
                    {Number(inv.dueAmount) > 0 && (
                      <button
                        type="button"
                        onClick={() => openPaymentModal(inv)}
                        className="px-2.5 py-1.5 rounded-lg bg-orange-100 text-brandOrange-700 text-xs font-semibold"
                      >
                        Receive Due
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onEditInvoice(inv)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(inv)}
                      className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-semibold"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Record Due Payment Modal */}
      {paymentTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <form
            onSubmit={handleRecordPayment}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-sm w-full overflow-hidden"
          >
            <div className="px-5 py-4 bg-navy-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">
                Receive Due — {paymentTarget.invoiceNumber}
              </h3>
              <button
                type="button"
                onClick={() => setPaymentTarget(null)}
                className="text-slate-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 flex justify-between">
                <span className="text-xs font-semibold text-slate-700">Outstanding Due</span>
                <span className="font-extrabold text-brandOrange-600">
                  {formatCurrencyExact(paymentTarget.dueAmount)}
                </span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Amount Received (₹) *
                </label>
                <input
                  type="number"
                  min="0.01"
                  max={paymentTarget.dueAmount}
                  step="any"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Payment Method
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaymentTarget(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-200/70"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Record Payment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Invoice Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Invoice & Restore Stock?"
        message={`Deleting invoice ${deleteTarget?.invoiceNumber} for "${deleteTarget?.customerName}" will permanently remove it and automatically restore all billed item quantities back into inventory.`}
        confirmLabel="Delete & Restore Stock"
        onConfirm={() => {
          if (deleteTarget) deleteInvoice(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
