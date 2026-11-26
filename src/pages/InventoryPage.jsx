import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  AlertTriangle,
  SlidersHorizontal,
  FileSpreadsheet,
  X,
  PackageCheck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PRODUCT_CATEGORIES, UNIT_OPTIONS } from '../data/businessInfo';
import { formatCurrency } from '../utils/formatters';
import { exportInventoryToExcel } from '../utils/exporters';
import ConfirmDialog from '../components/ConfirmDialog';

const EMPTY_PRODUCT = {
  sku: '',
  name: '',
  brand: '',
  category: PRODUCT_CATEGORIES[0],
  purchasePrice: '',
  sellingPrice: '',
  stock: '',
  unit: UNIT_OPTIONS[0],
  minStock: 10,
};

export default function InventoryPage() {
  const {
    products,
    lowStockProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    adjustProductStock,
    notify,
  } = useStore();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [stockFilter, setStockFilter] = useState('all');

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formState, setFormState] = useState(EMPTY_PRODUCT);
  const [formError, setFormError] = useState('');

  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustMode, setAdjustMode] = useState('add');
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);

  const valuation = useMemo(() => {
    let costValue = 0;
    let retailValue = 0;
    let totalUnits = 0;
    for (const p of products) {
      const stk = Number(p.stock) || 0;
      costValue += (Number(p.purchasePrice) || 0) * stk;
      retailValue += (Number(p.sellingPrice) || 0) * stk;
      totalUnits += stk;
    }
    return {
      costValue,
      retailValue,
      potentialMargin: retailValue - costValue,
      totalUnits,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q);
      const stk = Number(p.stock) || 0;
      const min = Number(p.minStock) || 0;
      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'low' && stk > 0 && stk <= min) ||
        (stockFilter === 'out' && stk <= 0) ||
        (stockFilter === 'alert' && stk <= min);
      return matchesCat && matchesSearch && matchesStock;
    });
  }, [products, search, categoryFilter, stockFilter]);

  const openAddModal = () => {
    setEditingProduct(null);
    setFormState({
      ...EMPTY_PRODUCT,
      sku: `SPH-${String(products.length + 1).padStart(3, '0')}`,
    });
    setFormError('');
    setProductModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormState({
      sku: product.sku || '',
      name: product.name || '',
      brand: product.brand || '',
      category: product.category || PRODUCT_CATEGORIES[0],
      purchasePrice: product.purchasePrice ?? '',
      sellingPrice: product.sellingPrice ?? '',
      stock: product.stock ?? '',
      unit: product.unit || UNIT_OPTIONS[0],
      minStock: product.minStock ?? 5,
    });
    setFormError('');
    setProductModalOpen(true);
  };

  const handleSaveProduct = (e) => {
    e.preventDefault();
    setFormError('');

    if (!formState.name.trim()) {
      setFormError('Product name is required.');
      return;
    }
    if (!formState.sku.trim()) {
      setFormError('SKU / Product Code is required.');
      return;
    }
    if (Number(formState.sellingPrice) < 0 || Number(formState.purchasePrice) < 0) {
      setFormError('Prices cannot be negative.');
      return;
    }
    if (Number(formState.stock) < 0 || Number(formState.minStock) < 0) {
      setFormError('Stock values cannot be negative.');
      return;
    }

    if (editingProduct) {
      updateProduct(editingProduct.id, {
        ...formState,
        name: formState.name.trim(),
        sku: formState.sku.trim(),
        brand: formState.brand.trim() || 'Generic',
      });
    } else {
      addProduct({
        ...formState,
        name: formState.name.trim(),
        sku: formState.sku.trim(),
        brand: formState.brand.trim() || 'Generic',
      });
    }
    setProductModalOpen(false);
  };

  const openAdjustModal = (product) => {
    setAdjustTarget(product);
    setAdjustMode('add');
    setAdjustQty('');
    setAdjustReason('');
  };

  const handleAdjustSubmit = (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const qty = Number(adjustQty);
    if (Number.isNaN(qty) || qty < 0) {
      notify('Please enter a valid non-negative quantity.', 'error');
      return;
    }
    const ok = adjustProductStock(adjustTarget.id, adjustMode, qty, adjustReason);
    if (ok) {
      setAdjustTarget(null);
    }
  };

  const unitChoices = Array.from(
    new Set([formState.unit, ...UNIT_OPTIONS].filter(Boolean))
  );

  return (
    <div className="space-y-5">
      {/* Valuation Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Products</p>
          <p className="text-2xl font-extrabold text-navy-900 mt-1">{products.length} SKUs</p>
          <p className="text-xs text-slate-500 mt-0.5">{valuation.totalUnits} total stock units</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Inventory Cost Value</p>
          <p className="text-2xl font-extrabold text-navy-900 mt-1">
            {formatCurrency(valuation.costValue)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Based on purchase price</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Inventory Retail Value</p>
          <p className="text-2xl font-extrabold text-sky-700 mt-1">
            {formatCurrency(valuation.retailValue)}
          </p>
          <p className="text-xs text-emerald-700 mt-0.5 font-medium">
            Est. Gross Margin: {formatCurrency(valuation.potentialMargin)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Low Stock Alerts</p>
          <p className="text-2xl font-extrabold text-brandOrange-600 mt-1">
            {lowStockProducts.length} Items
          </p>
          <p className="text-xs text-slate-500 mt-0.5">At or below minimum threshold</p>
        </div>
      </div>

      {/* Low Stock Notification Banner */}
      {lowStockProducts.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-brandOrange-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-navy-900">
                Low Stock Alert ({lowStockProducts.length} product
                {lowStockProducts.length > 1 ? 's' : ''})
              </h3>
              <p className="text-xs text-slate-700 mt-0.5">
                {lowStockProducts
                  .map((p) => `${p.name} (${p.stock}/${p.minStock} ${p.unit})`)
                  .join(' • ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStockFilter(stockFilter === 'alert' ? 'all' : 'alert')}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-brandOrange-500 hover:bg-brandOrange-600 text-white shrink-0"
          >
            {stockFilter === 'alert' ? 'Show All Products' : 'Filter Low Stock'}
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[210px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, brand, or SKU..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="All">All Categories</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="all">All Stock Levels</option>
            <option value="alert">Low &amp; Out of Stock</option>
            <option value="low">Low Stock Only</option>
            <option value="out">Out of Stock Only</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              exportInventoryToExcel(filteredProducts);
              notify('Exported inventory report to Excel.');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-navy-900"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs sm:text-sm font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Product Table (Desktop/Tablet) & Cards (Mobile) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-navy-900 text-white">
                <th className="py-3 px-4 font-semibold">SKU &amp; Product</th>
                <th className="py-3 px-3 font-semibold">Category</th>
                <th className="py-3 px-3 font-semibold text-right">Purchase</th>
                <th className="py-3 px-3 font-semibold text-right">Selling</th>
                <th className="py-3 px-3 font-semibold text-right">Stock</th>
                <th className="py-3 px-3 font-semibold text-right">Valuation</th>
                <th className="py-3 px-3 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No products match your search or filter.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isOut = Number(p.stock) <= 0;
                  const isLow = !isOut && Number(p.stock) <= Number(p.minStock);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4">
                        <div className="font-bold text-navy-900 flex items-center gap-2">
                          {p.name}
                          {p.isDemo && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-semibold">
                              DEMO
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          {p.sku} • {p.brand}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700">{p.category}</td>
                      <td className="py-3 px-3 text-right text-slate-600">
                        {formatCurrency(p.purchasePrice)}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-navy-900">
                        {formatCurrency(p.sellingPrice)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold">
                        {p.stock} {p.unit}
                        <div className="text-[10px] text-slate-400">Min: {p.minStock}</div>
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-sky-700">
                        {formatCurrency((Number(p.sellingPrice) || 0) * (Number(p.stock) || 0))}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isOut
                              ? 'bg-red-100 text-red-700'
                              : isLow
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openAdjustModal(p)}
                            className="p-1.5 rounded-lg text-sky-700 hover:bg-sky-50"
                            title="Adjust Stock"
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="p-1.5 rounded-lg text-navy-700 hover:bg-navy-50"
                            title="Edit Product"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                            title="Delete Product"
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

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-slate-200">
          {filteredProducts.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              No matching products found.
            </div>
          ) : (
            filteredProducts.map((p) => {
              const isOut = Number(p.stock) <= 0;
              const isLow = !isOut && Number(p.stock) <= Number(p.minStock);
              return (
                <div key={p.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-navy-900 text-sm">{p.name}</div>
                      <div className="text-xs text-slate-500">
                        {p.sku} • {p.brand} • {p.category}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        isOut
                          ? 'bg-red-100 text-red-700'
                          : isLow
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {isOut ? 'Out' : isLow ? 'Low Stock' : 'In Stock'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl">
                    <div>
                      <span className="text-slate-400 block">Selling</span>
                      <span className="font-bold text-navy-900">
                        {formatCurrency(p.sellingPrice)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Stock</span>
                      <span className="font-bold text-navy-900">
                        {p.stock} {p.unit}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Value</span>
                      <span className="font-bold text-sky-700">
                        {formatCurrency((Number(p.sellingPrice) || 0) * (Number(p.stock) || 0))}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openAdjustModal(p)}
                      className="px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-semibold"
                    >
                      Adjust Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="px-3 py-1.5 rounded-lg bg-navy-50 text-navy-900 text-xs font-semibold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-semibold"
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

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProduct}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden"
          >
            <div className="px-5 py-4 bg-navy-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    placeholder="e.g. Waterproof Plywood"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    SKU / Product Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.sku}
                    onChange={(e) => setFormState({ ...formState, sku: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Brand</label>
                  <input
                    type="text"
                    value={formState.brand}
                    onChange={(e) => setFormState({ ...formState, brand: e.target.value })}
                    placeholder="e.g. Asian Paints, Generic"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Category
                  </label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Unit</label>
                  <select
                    value={formState.unit}
                    onChange={(e) => setFormState({ ...formState, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {unitChoices.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Purchase Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={formState.purchasePrice}
                    onChange={(e) =>
                      setFormState({ ...formState, purchasePrice: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={formState.sellingPrice}
                    onChange={(e) =>
                      setFormState({ ...formState, sellingPrice: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Available Stock *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={formState.stock}
                    onChange={(e) => setFormState({ ...formState, stock: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Min Stock Alert *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={formState.minStock}
                    onChange={(e) => setFormState({ ...formState, minStock: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-200/70"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-sm font-bold bg-navy-900 hover:bg-navy-800 text-white"
              >
                {editingProduct ? 'Save Changes' : 'Add Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <form
            onSubmit={handleAdjustSubmit}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden"
          >
            <div className="px-5 py-4 bg-navy-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PackageCheck className="w-5 h-5 text-brandOrange-500" />
                <h3 className="font-bold text-base">Adjust Stock — {adjustTarget.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="text-slate-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-between">
                <span className="text-xs font-semibold text-navy-900">Current Stock</span>
                <span className="text-base font-extrabold text-navy-900">
                  {adjustTarget.stock} {adjustTarget.unit}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Adjustment Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'add', label: '+ Add Stock' },
                    { id: 'reduce', label: '- Reduce' },
                    { id: 'set', label: '= Set Exact' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setAdjustMode(m.id)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border ${
                        adjustMode === m.id
                          ? 'bg-navy-900 text-white border-navy-900'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Quantity ({adjustTarget.unit}) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  placeholder="Enter quantity"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Reason / Note (Optional)
                </label>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. New supplier delivery, Damaged sheet"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-200/70"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-sm font-bold bg-brandOrange-500 hover:bg-brandOrange-600 text-white"
              >
                Update Stock
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Product Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product?"
        message={`Are you sure you want to remove "${deleteTarget?.name}" (${deleteTarget?.sku}) from inventory? Existing historical invoices will remain intact.`}
        confirmLabel="Delete Product"
        onConfirm={() => {
          if (deleteTarget) deleteProduct(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
