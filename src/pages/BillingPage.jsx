import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Plus,
  Trash2,
  Save,
  Printer,
  Download,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  GST_RATES,
  PAYMENT_METHODS,
  PRODUCT_CATEGORIES,
  UNIT_OPTIONS,
} from '../data/businessInfo';
import { calculateInvoiceTotals } from '../utils/calculations';
import { formatCurrency, formatCurrencyExact, getTodayIso } from '../utils/formatters';

export default function BillingPage({
  editingInvoice,
  onClearEditing,
  onPreviewInvoice,
  onShareWhatsApp,
}) {
  const {
    products,
    customers,
    nextInvoiceNumber,
    createInvoice,
    updateInvoice,
    notify,
  } = useStore();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Form state
  const [invoiceNumber, setInvoiceNumber] = useState(nextInvoiceNumber);
  const [invoiceDate, setInvoiceDate] = useState(getTodayIso());
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [items, setItems] = useState([]);
  const [discountType, setDiscountType] = useState('percent');
  const [discountValue, setDiscountValue] = useState(0);
  const [gstRate, setGstRate] = useState(18);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paidAmountInput, setPaidAmountInput] = useState('');
  const [autoFullPay, setAutoFullPay] = useState(true);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [lastSavedInvoice, setLastSavedInvoice] = useState(null);

  // Sync when editing an existing invoice
  useEffect(() => {
    if (editingInvoice) {
      setInvoiceNumber(editingInvoice.invoiceNumber);
      setInvoiceDate(editingInvoice.date || getTodayIso());
      setSelectedCustomerId(editingInvoice.customerId || '');
      setCustomerName(editingInvoice.customerName || '');
      setCustomerMobile(editingInvoice.customerMobile || '');
      setItems((editingInvoice.items || []).map((it) => ({ ...it })));
      setDiscountType(editingInvoice.discountType || 'percent');
      setDiscountValue(editingInvoice.discountValue ?? 0);
      setGstRate(editingInvoice.gstRate ?? 18);
      setPaymentMethod(editingInvoice.paymentMethod || 'Cash');
      setAutoFullPay(false);
      setPaidAmountInput(String(editingInvoice.paidAmount ?? 0));
      setNotes(editingInvoice.notes || '');
      setFormError('');
      setLastSavedInvoice(null);
    }
  }, [editingInvoice]);

  useEffect(() => {
    if (!editingInvoice && !lastSavedInvoice) {
      setInvoiceNumber(nextInvoiceNumber);
    }
  }, [nextInvoiceNumber, editingInvoice, lastSavedInvoice]);

  const productsMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  // If editing, calculate effective stock available = current stock + qty already in original invoice
  const originalQtyMap = useMemo(() => {
    const map = new Map();
    if (editingInvoice) {
      for (const item of editingInvoice.items || []) {
        map.set(item.productId, (map.get(item.productId) || 0) + (Number(item.quantity) || 0));
      }
    }
    return map;
  }, [editingInvoice]);

  const getAvailableStockForProduct = (productId) => {
    const prod = productsMap.get(productId);
    if (!prod) return 0;
    return Number(prod.stock) + (originalQtyMap.get(productId) || 0);
  };

  const getInCartQtyForProduct = (productId) =>
    items
      .filter((i) => i.productId === productId)
      .reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, searchTerm, selectedCategory]);

  const totals = useMemo(
    () =>
      calculateInvoiceTotals({
        items,
        discountType,
        discountValue,
        gstRate,
        paidAmount: autoFullPay ? null : paidAmountInput,
      }),
    [items, discountType, discountValue, gstRate, autoFullPay, paidAmountInput]
  );

  const handleSelectCustomer = (custId) => {
    setSelectedCustomerId(custId);
    if (!custId) return;
    const found = customers.find((c) => c.id === custId);
    if (found) {
      setCustomerName(found.name);
      setCustomerMobile(found.mobile || '');
    }
  };

  const handleAddProductToBill = (product) => {
    setFormError('');
    const maxAvail = getAvailableStockForProduct(product.id);
    const currentInCart = getInCartQtyForProduct(product.id);

    if (maxAvail <= 0) {
      notify(`"${product.name}" is out of stock.`, 'error');
      return;
    }

    if (currentInCart + 1 > maxAvail) {
      notify(
        `Cannot add more "${product.name}". Available stock: ${maxAvail} ${product.unit}.`,
        'error'
      );
      return;
    }

    const existingIdx = items.findIndex((it) => it.productId === product.id);
    if (existingIdx >= 0) {
      setItems((prev) =>
        prev.map((it, idx) =>
          idx === existingIdx
            ? {
                ...it,
                quantity: Number(it.quantity) + 1,
                total: (Number(it.quantity) + 1) * Number(it.rate),
              }
            : it
        )
      );
    } else {
      setItems((prev) => [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          sku: product.sku,
          quantity: 1,
          unit: product.unit,
          rate: Number(product.sellingPrice),
          purchasePrice: Number(product.purchasePrice) || 0,
          total: Number(product.sellingPrice),
        },
      ]);
    }
  };

  const handleUpdateLineItem = (idx, field, value) => {
    setFormError('');
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = { ...item, [field]: value };
        if (field === 'quantity' || field === 'rate') {
          const qty = Number(updated.quantity) || 0;
          const rate = Number(updated.rate) || 0;
          updated.total = Math.round(qty * rate * 100) / 100;
        }
        return updated;
      })
    );
  };

  const handleRemoveLineItem = (idx) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleResetForm = () => {
    onClearEditing?.();
    setInvoiceNumber(nextInvoiceNumber);
    setInvoiceDate(getTodayIso());
    setSelectedCustomerId('');
    setCustomerName('');
    setCustomerMobile('');
    setItems([]);
    setDiscountType('percent');
    setDiscountValue(0);
    setGstRate(18);
    setPaymentMethod('Cash');
    setAutoFullPay(true);
    setPaidAmountInput('');
    setNotes('');
    setFormError('');
    setLastSavedInvoice(null);
  };

  const buildDraftPayload = () => {
    const normalizedItems = items.map((it) => ({
      ...it,
      quantity: Number(it.quantity) || 0,
      rate: Number(it.rate) || 0,
      total: Math.round((Number(it.quantity) || 0) * (Number(it.rate) || 0) * 100) / 100,
    }));

    return {
      invoiceNumber: invoiceNumber.trim() || nextInvoiceNumber,
      date: invoiceDate,
      customerId: selectedCustomerId || null,
      customerName: customerName.trim() || 'Walk-in Customer',
      customerMobile: customerMobile.trim(),
      items: normalizedItems,
      subtotal: totals.subtotal,
      discountType,
      discountValue: Number(discountValue) || 0,
      discountAmount: totals.discountAmount,
      taxableAmount: totals.taxableAmount,
      gstRate: Number(gstRate) || 0,
      gstAmount: totals.gstAmount,
      grandTotal: totals.grandTotal,
      paymentMethod,
      paidAmount: totals.paidAmount,
      dueAmount: totals.dueAmount,
      notes: notes.trim(),
    };
  };

  const saveBillCore = (openPrintPreview = false) => {
    setFormError('');

    if (!customerName.trim()) {
      setFormError('Please enter a customer name or select an existing customer.');
      return;
    }
    if (customerMobile.trim() && customerMobile.replace(/\D/g, '').length < 10) {
      setFormError('Please enter a valid 10-digit mobile number (or leave blank for walk-in).');
      return;
    }
    if (!invoiceDate) {
      setFormError('Please select an invoice date.');
      return;
    }
    if (items.length === 0) {
      setFormError('Please add at least one product to the bill.');
      return;
    }

    // Validate cumulative quantities against stock
    const qtyByProduct = new Map();
    for (const item of items) {
      const q = Number(item.quantity);
      if (Number.isNaN(q) || q <= 0) {
        setFormError(`Quantity for "${item.name}" must be greater than 0.`);
        return;
      }
      if (Number(item.rate) < 0) {
        setFormError(`Rate for "${item.name}" cannot be negative.`);
        return;
      }
      qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) || 0) + q);
    }

    for (const [productId, totalReq] of qtyByProduct.entries()) {
      const prod = productsMap.get(productId);
      const avail = getAvailableStockForProduct(productId);
      if (totalReq > avail) {
        setFormError(
          `Requested quantity for "${prod?.name || 'Product'}" (${totalReq}) exceeds available stock (${avail}).`
        );
        return;
      }
    }

    const payload = buildDraftPayload();

    const result = editingInvoice
      ? updateInvoice(editingInvoice.id, payload)
      : createInvoice(payload);

    if (!result.ok) {
      setFormError(result.error);
      notify(result.error, 'error');
      return;
    }

    setLastSavedInvoice(result.invoice);
    if (editingInvoice) {
      onClearEditing?.();
    } else {
      setItems([]);
      setCustomerName('');
      setCustomerMobile('');
      setSelectedCustomerId('');
      setDiscountValue(0);
      setPaidAmountInput('');
      setAutoFullPay(true);
      setNotes('');
    }

    if (openPrintPreview) {
      onPreviewInvoice(result.invoice);
    }
  };

  const handleSaveBill = (e) => {
    e.preventDefault();
    saveBillCore(false);
  };

  const handleQuickPreview = () => {
    if (items.length > 0) {
      onPreviewInvoice(buildDraftPayload());
      return;
    }
    if (lastSavedInvoice) {
      onPreviewInvoice(lastSavedInvoice);
      return;
    }
    notify('Add at least one product to preview or print a bill.', 'info');
  };

  const handleQuickWhatsApp = () => {
    if (items.length > 0) {
      onShareWhatsApp(buildDraftPayload());
      return;
    }
    if (lastSavedInvoice) {
      onShareWhatsApp(lastSavedInvoice);
      return;
    }
    notify('Add at least one product or save a bill first to share on WhatsApp.', 'info');
  };

  return (
    <div className="space-y-5">
      {/* Edit Mode Banner */}
      {editingInvoice && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-amber-900 font-semibold">
            Editing Invoice <span className="font-extrabold">{editingInvoice.invoiceNumber}</span>{' '}
            — Stock changes will be automatically reconciled upon saving.
          </div>
          <button
            type="button"
            onClick={handleResetForm}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            <X className="w-3.5 h-3.5" /> Cancel Edit
          </button>
        </div>
      )}

      {/* Post-Save Quick Actions Banner */}
      {lastSavedInvoice && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-extrabold text-emerald-900">
                Bill {lastSavedInvoice.invoiceNumber} Saved! ({formatCurrencyExact(lastSavedInvoice.grandTotal)})
              </h3>
              <p className="text-xs text-emerald-700">
                Inventory stock and customer ledger have been updated automatically.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onPreviewInvoice(lastSavedInvoice)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-navy-900 text-white hover:bg-navy-800"
            >
              <Printer className="w-3.5 h-3.5" /> Print / View
            </button>
            <button
              type="button"
              onClick={() => onPreviewInvoice(lastSavedInvoice)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-brandOrange-500 text-white hover:bg-brandOrange-600"
            >
              <Download className="w-3.5 h-3.5" /> PDF
            </button>
            <button
              type="button"
              onClick={() => onShareWhatsApp(lastSavedInvoice)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              className="px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100"
            >
              Start Fresh
            </button>
          </div>
        </div>
      )}

      {/* Main Split POS Layout (60% Products / 40% Invoice) */}
      <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-6 items-start">
        {/* Left: Product Catalog (60%) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-navy-900">Select Products</h2>
              <p className="text-xs text-slate-500">Tap any item to add to the current bill</p>
            </div>
            <span className="text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full">
              {filteredProducts.length} items
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search product name, brand, or SKU..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['All', ...PRODUCT_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-sky-50 hover:text-navy-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-[580px] overflow-y-auto pr-1">
            {filteredProducts.length === 0 ? (
              <div className="col-span-full text-center py-8 text-sm text-slate-400">
                No matching products found.
              </div>
            ) : (
              filteredProducts.map((product) => {
                const avail = getAvailableStockForProduct(product.id);
                const inCart = getInCartQtyForProduct(product.id);
                const outOfStock = avail <= 0;
                const isLow = avail > 0 && avail <= Number(product.minStock);

                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => handleAddProductToBill(product)}
                    className={`text-left p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                      outOfStock
                        ? 'bg-slate-50 border-slate-200 opacity-55 cursor-not-allowed'
                        : inCart > 0
                        ? 'bg-sky-50/70 border-sky-400 ring-1 ring-sky-200 hover:bg-sky-50'
                        : 'bg-white border-slate-200 hover:border-navy-400 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-navy-900 truncate">
                          {product.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {product.brand} • {product.category}
                        </div>
                      </div>
                      <span className="w-6 h-6 rounded-lg bg-navy-900 text-white flex items-center justify-center shrink-0">
                        <Plus className="w-3.5 h-3.5" />
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                      <span className="font-extrabold text-brandOrange-600">
                        {formatCurrency(product.sellingPrice)}
                        <span className="font-normal text-slate-400">/{product.unit}</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          outOfStock
                            ? 'bg-red-100 text-red-700'
                            : isLow
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {outOfStock ? 'Out of Stock' : `${avail} ${product.unit}`}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Invoice Form & Cart (40%) */}
        <form
          onSubmit={handleSaveBill}
          className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-base font-bold text-navy-900">
                {editingInvoice ? 'Edit Invoice' : 'Create New Invoice'}
              </h2>
              <p className="text-xs text-slate-500">
                Auto-calculates GST, discount, balance &amp; stock deduction
              </p>
            </div>
            <div className="text-right">
              <span className="text-[11px] uppercase font-semibold text-slate-400 block">
                Invoice Number
              </span>
              <span className="text-sm font-extrabold text-navy-900 bg-navy-50 px-3 py-1 rounded-lg border border-navy-100 inline-block">
                {invoiceNumber}
              </span>
            </div>
          </div>

          {formError && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{formError}</span>
            </div>
          )}

          {/* Customer & Invoice Meta */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Select Saved Customer (Optional)
              </label>
              <div className="relative">
                <select
                  value={selectedCustomerId}
                  onChange={(e) => handleSelectCustomer(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="">-- Walk-in / New Customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.mobile || 'No Phone'})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Invoice Date *
              </label>
              <input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter customer full name"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Mobile Number (for WhatsApp / Ledger)
              </label>
              <input
                type="tel"
                value={customerMobile}
                onChange={(e) => setCustomerMobile(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Bill Items ({items.length})
              </h3>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => setItems([])}
                  className="text-xs text-red-600 hover:underline font-medium"
                >
                  Clear all items
                </button>
              )}
            </div>

            {items.length === 0 ? (
              <div className="py-8 px-4 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500">
                No products added yet. Click any product on the left to add it to this bill.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-navy-50 text-navy-900 border-b border-slate-200">
                      <th className="py-2 px-2.5 font-semibold">Product</th>
                      <th className="py-2 px-2 font-semibold w-20">Qty</th>
                      <th className="py-2 px-2 font-semibold w-28">Unit</th>
                      <th className="py-2 px-2 font-semibold w-24">Rate (₹)</th>
                      <th className="py-2 px-2.5 font-semibold text-right">Total</th>
                      <th className="py-2 px-2 text-center w-9"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item, idx) => {
                      const avail = getAvailableStockForProduct(item.productId);
                      const unitList = Array.from(
                        new Set([item.unit, ...UNIT_OPTIONS].filter(Boolean))
                      );
                      const overStock = Number(item.quantity) > avail;

                      return (
                        <tr key={`${item.productId}-${idx}`} className="align-middle">
                          <td className="py-2 px-2.5">
                            <div className="font-bold text-navy-900">{item.name}</div>
                            <div
                              className={`text-[10px] ${
                                overStock ? 'text-red-600 font-bold' : 'text-slate-400'
                              }`}
                            >
                              Avail: {avail}
                            </div>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              min="0.01"
                              step="any"
                              value={item.quantity}
                              onChange={(e) =>
                                handleUpdateLineItem(idx, 'quantity', e.target.value)
                              }
                              className={`w-full px-2 py-1.5 rounded-lg border text-xs font-semibold ${
                                overStock
                                  ? 'border-red-500 bg-red-50 text-red-700'
                                  : 'border-slate-300'
                              }`}
                            />
                          </td>
                          <td className="py-2 px-2">
                            <select
                              value={item.unit}
                              onChange={(e) => handleUpdateLineItem(idx, 'unit', e.target.value)}
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                            >
                              {unitList.map((u) => (
                                <option key={u} value={u}>
                                  {u}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={item.rate}
                              onChange={(e) => handleUpdateLineItem(idx, 'rate', e.target.value)}
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold"
                            />
                          </td>
                          <td className="py-2 px-2.5 text-right font-bold text-navy-900 whitespace-nowrap">
                            {formatCurrencyExact(
                              (Number(item.quantity) || 0) * (Number(item.rate) || 0)
                            )}
                          </td>
                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveLineItem(idx)}
                              className="p-1 text-slate-400 hover:text-red-600 rounded"
                              aria-label="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Discount, GST & Payment Summary (Stacked Full-Width Rows) */}
          <div className="grid grid-cols-1 gap-4 pt-2">
            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Discount Type
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="percent">Percent (%)</option>
                    <option value="fixed">Fixed (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Discount Value
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    GST Rate (%)
                  </label>
                  <select
                    value={gstRate}
                    onChange={(e) => setGstRate(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {GST_RATES.map((rate) => (
                      <option key={rate} value={rate}>
                        {rate}% GST
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-600">Paid Amount (₹)</label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoFullPay}
                        onChange={(e) => {
                          setAutoFullPay(e.target.checked);
                          if (!e.target.checked) {
                            setPaidAmountInput(String(totals.grandTotal));
                          }
                        }}
                        className="rounded border-slate-300"
                      />
                      Full Payment
                    </label>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    disabled={autoFullPay}
                    value={autoFullPay ? totals.grandTotal : paidAmountInput}
                    onChange={(e) => setPaidAmountInput(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Delivery note or remarks..."
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Totals Breakdown */}
            <div className="bg-navy-900 text-white p-4 rounded-xl flex flex-col justify-between space-y-4">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-sky-200">
                  <span>Subtotal</span>
                  <span className="font-semibold text-white">
                    {formatCurrencyExact(totals.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-sky-200">
                  <span>Discount</span>
                  <span className="font-semibold text-emerald-300">
                    - {formatCurrencyExact(totals.discountAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-sky-200">
                  <span>Taxable Amount</span>
                  <span className="font-semibold text-white">
                    {formatCurrencyExact(totals.taxableAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-sky-200">
                  <span>GST ({gstRate}%)</span>
                  <span className="font-semibold text-white">
                    {formatCurrencyExact(totals.gstAmount)}
                  </span>
                </div>
                <div className="pt-2.5 border-t border-navy-700 flex justify-between items-baseline">
                  <span className="text-sm font-bold">Grand Total</span>
                  <span className="text-2xl font-extrabold text-brandOrange-500">
                    {formatCurrencyExact(totals.grandTotal)}
                  </span>
                </div>
                <div className="flex justify-between text-emerald-300 font-semibold pt-1">
                  <span>Paid</span>
                  <span>{formatCurrencyExact(totals.paidAmount)}</span>
                </div>
                <div className="flex justify-between text-amber-300 font-bold">
                  <span>Due Balance</span>
                  <span>{formatCurrencyExact(totals.dueAmount)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="submit"
                    className="w-full py-2.5 px-3 rounded-xl bg-brandOrange-500 hover:bg-brandOrange-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md transition-colors whitespace-nowrap"
                  >
                    <Save className="w-4 h-4 shrink-0" />
                    {editingInvoice ? 'Update Bill' : 'Save Bill'}
                  </button>
                  <button
                    type="button"
                    onClick={() => saveBillCore(true)}
                    className="w-full py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md transition-colors whitespace-nowrap"
                  >
                    <Printer className="w-4 h-4 shrink-0" />
                    {editingInvoice ? 'Update & Print' : 'Save & Print Bill'}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={handleQuickPreview}
                    className="py-2 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center justify-center gap-1.5 border border-white/15 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5 shrink-0" />
                    Print Bill
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickPreview}
                    className="py-2 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center justify-center gap-1.5 border border-white/15 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    PDF Bill
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickWhatsApp}
                    className="py-2 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    WhatsApp
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
