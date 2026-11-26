import React, { useState, useMemo } from 'react';
import {
  Search,
  UserPlus,
  Edit3,
  Trash2,
  Phone,
  MapPin,
  Receipt,
  X,
  Eye,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCurrencyExact, formatDate, getPaymentStatus } from '../utils/formatters';
import ConfirmDialog from '../components/ConfirmDialog';

const EMPTY_CUSTOMER = {
  name: '',
  mobile: '',
  address: '',
};

export default function CustomersPage({ onPreviewInvoice }) {
  const { customers, invoices, addCustomer, updateCustomer, deleteCustomer } = useStore();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [formState, setFormState] = useState(EMPTY_CUSTOMER);
  const [formError, setFormError] = useState('');

  const [historyCustomer, setHistoryCustomer] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Aggregate purchase history & dues per customer
  const customerStatsMap = useMemo(() => {
    const map = new Map();
    for (const c of customers) {
      map.set(c.id, {
        invoices: [],
        totalPurchase: 0,
        totalPaid: 0,
        totalDue: 0,
      });
    }

    for (const inv of invoices) {
      const targetId =
        inv.customerId && map.has(inv.customerId)
          ? inv.customerId
          : customers.find(
              (c) =>
                c.name.toLowerCase() === (inv.customerName || '').toLowerCase() ||
                (c.mobile && inv.customerMobile && c.mobile === inv.customerMobile)
            )?.id;

      if (targetId && map.has(targetId)) {
        const entry = map.get(targetId);
        entry.invoices.push(inv);
        entry.totalPurchase += Number(inv.grandTotal) || 0;
        entry.totalPaid += Number(inv.paidAmount) || 0;
        entry.totalDue += Number(inv.dueAmount) || 0;
      }
    }

    for (const entry of map.values()) {
      entry.invoices.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    }

    return map;
  }, [customers, invoices]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.mobile || '').toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q)
    );
  }, [customers, search]);

  const totalOutstanding = useMemo(() => {
    let sum = 0;
    for (const st of customerStatsMap.values()) {
      sum += st.totalDue;
    }
    return sum;
  }, [customerStatsMap]);

  const openAddModal = () => {
    setEditingCustomer(null);
    setFormState(EMPTY_CUSTOMER);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (customer) => {
    setEditingCustomer(customer);
    setFormState({
      name: customer.name || '',
      mobile: customer.mobile || '',
      address: customer.address || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveCustomer = (e) => {
    e.preventDefault();
    setFormError('');

    if (!formState.name.trim()) {
      setFormError('Customer name is required.');
      return;
    }
    if (formState.mobile.trim() && formState.mobile.replace(/\D/g, '').length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (editingCustomer) {
      updateCustomer(editingCustomer.id, {
        name: formState.name.trim(),
        mobile: formState.mobile.trim(),
        address: formState.address.trim(),
      });
    } else {
      addCustomer(formState);
    }
    setModalOpen(false);
  };

  const historyStats = historyCustomer ? customerStatsMap.get(historyCustomer.id) : null;

  return (
    <div className="space-y-5">
      {/* Header Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Customers</p>
          <p className="text-2xl font-extrabold text-navy-900 mt-1">{customers.length}</p>
          <p className="text-xs text-slate-500 mt-0.5">Saved customer accounts</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Receivables</p>
          <p className="text-2xl font-extrabold text-brandOrange-600 mt-1">
            {formatCurrencyExact(totalOutstanding)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Outstanding customer dues</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Customer Directory</p>
            <p className="text-xs text-slate-600 mt-1">
              Track purchase history &amp; balances
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs sm:text-sm font-bold shadow-sm shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            Add Customer
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, mobile, or address..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
      </div>

      {/* Customer Cards Grid */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
          No customers match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCustomers.map((customer) => {
            const st = customerStatsMap.get(customer.id) || {
              invoices: [],
              totalPurchase: 0,
              totalPaid: 0,
              totalDue: 0,
            };

            return (
              <div
                key={customer.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-sky-300 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-navy-900 flex items-center gap-2">
                        {customer.name}
                        {customer.isDemo && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-semibold">
                            DEMO
                          </span>
                        )}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 mt-1">
                        <Phone className="w-3.5 h-3.5 text-sky-600" />
                        <span>{customer.mobile || 'No mobile'}</span>
                      </div>
                      <div className="flex items-start gap-1.5 text-xs text-slate-500 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{customer.address || 'No address saved'}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(customer)}
                        className="p-1.5 rounded-lg text-navy-700 hover:bg-navy-50"
                        title="Edit Customer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(customer)}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                        title="Delete Customer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                    <div className="bg-slate-50 p-2 rounded-xl">
                      <span className="text-slate-400 block">Bills</span>
                      <span className="font-bold text-navy-900">{st.invoices.length}</span>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-xl">
                      <span className="text-slate-400 block">Purchases</span>
                      <span className="font-bold text-navy-900">
                        {formatCurrencyExact(st.totalPurchase)}
                      </span>
                    </div>
                    <div
                      className={`p-2 rounded-xl ${
                        st.totalDue > 0 ? 'bg-orange-50' : 'bg-emerald-50'
                      }`}
                    >
                      <span className="text-slate-500 block">Due</span>
                      <span
                        className={`font-bold ${
                          st.totalDue > 0 ? 'text-brandOrange-600' : 'text-emerald-700'
                        }`}
                      >
                        {formatCurrencyExact(st.totalDue)}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setHistoryCustomer(customer)}
                  className="w-full py-2 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 text-navy-900 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Receipt className="w-3.5 h-3.5 text-sky-700" />
                  View Purchase History ({st.invoices.length})
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveCustomer}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden"
          >
            <div className="px-5 py-4 bg-navy-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">
                {editingCustomer ? 'Edit Customer' : 'Add New Customer'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-sm">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="Full name or business name"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={formState.mobile}
                  onChange={(e) => setFormState({ ...formState, mobile: e.target.value })}
                  placeholder="10-digit mobile number"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Address
                </label>
                <textarea
                  rows={2}
                  value={formState.address}
                  onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                  placeholder="Village / Town, District"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-200/70"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-sm font-bold bg-navy-900 hover:bg-navy-800 text-white"
              >
                {editingCustomer ? 'Save Changes' : 'Add Customer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Customer Purchase History Modal */}
      {historyCustomer && historyStats && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-navy-900 text-white flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-bold text-base">
                  Purchase History — {historyCustomer.name}
                </h3>
                <p className="text-xs text-sky-200">
                  {historyCustomer.mobile || 'No phone'} • {historyCustomer.address || 'No address'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryCustomer(null)}
                className="text-slate-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-3 gap-3 text-xs shrink-0">
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-slate-400 block">Total Purchases</span>
                <span className="text-sm font-extrabold text-navy-900">
                  {formatCurrencyExact(historyStats.totalPurchase)}
                </span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-slate-400 block">Total Paid</span>
                <span className="text-sm font-extrabold text-emerald-700">
                  {formatCurrencyExact(historyStats.totalPaid)}
                </span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="text-slate-400 block">Outstanding Due</span>
                <span className="text-sm font-extrabold text-brandOrange-600">
                  {formatCurrencyExact(historyStats.totalDue)}
                </span>
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1">
              {historyStats.invoices.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-400">
                  No invoices recorded for this customer yet.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-semibold">Invoice #</th>
                      <th className="py-2 font-semibold">Date</th>
                      <th className="py-2 font-semibold text-right">Total</th>
                      <th className="py-2 font-semibold text-right">Due</th>
                      <th className="py-2 font-semibold">Status</th>
                      <th className="py-2 font-semibold text-right">View</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {historyStats.invoices.map((inv) => {
                      const status = getPaymentStatus(inv);
                      return (
                        <tr key={inv.id}>
                          <td className="py-2.5 font-bold text-navy-900">{inv.invoiceNumber}</td>
                          <td className="py-2.5 text-slate-600">{formatDate(inv.date)}</td>
                          <td className="py-2.5 text-right font-semibold">
                            {formatCurrencyExact(inv.grandTotal)}
                          </td>
                          <td className="py-2.5 text-right text-brandOrange-600 font-semibold">
                            {formatCurrencyExact(inv.dueAmount)}
                          </td>
                          <td className="py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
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
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => onPreviewInvoice(inv)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-navy-900 text-white text-[11px] font-semibold"
                            >
                              <Eye className="w-3 h-3" /> Open
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Customer Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Customer?"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Their past invoices will remain in Bill History.`}
        confirmLabel="Delete Customer"
        onConfirm={() => {
          if (deleteTarget) deleteCustomer(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
