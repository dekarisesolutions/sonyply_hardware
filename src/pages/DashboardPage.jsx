import React, { useMemo, useState } from 'react';
import {
  IndianRupee,
  Calendar,
  FileText,
  Package,
  AlertTriangle,
  Warehouse,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCurrency, formatDate, getPaymentStatus, getTodayIso } from '../utils/formatters';
import { isDateInRange } from '../utils/calculations';
import SalesChart from '../components/SalesChart';

const DATE_FILTERS = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'custom', label: 'Custom Date' },
];

export default function DashboardPage({ onNavigate, onPreviewInvoice }) {
  const { products, invoices, lowStockProducts } = useStore();
  const [dateFilter, setDateFilter] = useState('month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const todayIso = getTodayIso();

  const filteredInvoices = useMemo(
    () =>
      invoices.filter((inv) =>
        isDateInRange(inv.date, dateFilter, customStart, customEnd)
      ),
    [invoices, dateFilter, customStart, customEnd]
  );

  const metrics = useMemo(() => {
    const filteredSales = filteredInvoices.reduce(
      (sum, inv) => sum + (Number(inv.grandTotal) || 0),
      0
    );
    const todaysSales = invoices
      .filter((inv) => inv.date === todayIso)
      .reduce((sum, inv) => sum + (Number(inv.grandTotal) || 0), 0);

    const inventoryRetailValue = products.reduce(
      (sum, p) => sum + (Number(p.sellingPrice) || 0) * (Number(p.stock) || 0),
      0
    );
    const inventoryCostValue = products.reduce(
      (sum, p) => sum + (Number(p.purchasePrice) || 0) * (Number(p.stock) || 0),
      0
    );

    const totalOutstanding = filteredInvoices.reduce(
      (sum, inv) => sum + (Number(inv.dueAmount) || 0),
      0
    );

    return {
      filteredSales,
      todaysSales,
      filteredBillCount: filteredInvoices.length,
      totalAllBills: invoices.length,
      totalProducts: products.length,
      lowStockCount: lowStockProducts.length,
      inventoryRetailValue,
      inventoryCostValue,
      totalOutstanding,
    };
  }, [filteredInvoices, invoices, products, lowStockProducts, todayIso]);

  // Daily Sales Overview Chart Data (grouped by date for filtered invoices, sorted chronologically)
  const salesOverviewData = useMemo(() => {
    const map = new Map();
    for (const inv of filteredInvoices) {
      const key = inv.date || 'Unknown';
      const entry = map.get(key) || { date: key, value: 0, count: 0 };
      entry.value += Number(inv.grandTotal) || 0;
      entry.count += 1;
      map.set(key, entry);
    }
    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-10)
      .map((entry) => ({
        label: formatDate(entry.date).replace(/ \d{4}$/, ''),
        value: Math.round(entry.value),
        count: entry.count,
        highlight: entry.date === todayIso,
      }));
  }, [filteredInvoices, todayIso]);

  // Monthly Sales Summary (last 6 months across all stored invoices)
  const monthlySummary = useMemo(() => {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      months.push({ key, label, value: 0, count: 0, collected: 0, due: 0 });
    }
    const monthMap = new Map(months.map((m) => [m.key, m]));
    for (const inv of invoices) {
      if (!inv.date) continue;
      const ym = inv.date.slice(0, 7);
      const bucket = monthMap.get(ym);
      if (bucket) {
        bucket.value += Number(inv.grandTotal) || 0;
        bucket.collected += Number(inv.paidAmount) || 0;
        bucket.due += Number(inv.dueAmount) || 0;
        bucket.count += 1;
      }
    }
    return months;
  }, [invoices]);

  // Top Selling Products (in selected filter)
  const topSellingProducts = useMemo(() => {
    const map = new Map();
    for (const inv of filteredInvoices) {
      for (const item of inv.items || []) {
        const key = item.productId || item.name;
        const prev = map.get(key) || {
          name: item.name,
          unit: item.unit,
          qty: 0,
          revenue: 0,
        };
        prev.qty += Number(item.quantity) || 0;
        prev.revenue += Number(item.total) || 0;
        map.set(key, prev);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [filteredInvoices]);

  const recentTransactions = useMemo(
    () =>
      [...filteredInvoices]
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        .slice(0, 6),
    [filteredInvoices]
  );

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
          <Calendar className="w-4 h-4 text-sky-600" />
          <span>Analytics Period:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {DATE_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setDateFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                dateFilter === f.id
                  ? 'bg-navy-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-sky-50 hover:text-navy-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {dateFilter === 'custom' && (
          <div className="w-full sm:w-auto flex flex-wrap items-center gap-2 pt-2 sm:pt-0">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
              aria-label="Start date"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
              aria-label="End date"
            />
          </div>
        )}
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <KpiCard
          title="Total Sales (Filtered)"
          value={formatCurrency(metrics.filteredSales)}
          subtitle={`Outstanding Due: ${formatCurrency(metrics.totalOutstanding)}`}
          icon={IndianRupee}
          accent="navy"
        />
        <KpiCard
          title="Today's Sales"
          value={formatCurrency(metrics.todaysSales)}
          subtitle={`Date: ${formatDate(todayIso)}`}
          icon={TrendingUp}
          accent="orange"
        />
        <KpiCard
          title="Total Bills"
          value={String(metrics.filteredBillCount)}
          subtitle={`All-time stored bills: ${metrics.totalAllBills}`}
          icon={FileText}
          accent="sky"
          onClick={() => onNavigate('history')}
        />
        <KpiCard
          title="Total Products"
          value={String(metrics.totalProducts)}
          subtitle="Active hardware & plywood SKUs"
          icon={Package}
          accent="sky"
          onClick={() => onNavigate('inventory')}
        />
        <KpiCard
          title="Low Stock Products"
          value={String(metrics.lowStockCount)}
          subtitle={
            metrics.lowStockCount > 0
              ? 'Needs restocking attention'
              : 'All stock levels healthy'
          }
          icon={AlertTriangle}
          accent={metrics.lowStockCount > 0 ? 'orange' : 'emerald'}
          onClick={() => onNavigate('inventory')}
        />
        <KpiCard
          title="Total Inventory Value"
          value={formatCurrency(metrics.inventoryRetailValue)}
          subtitle={`Purchase Cost Basis: ${formatCurrency(metrics.inventoryCostValue)}`}
          icon={Warehouse}
          accent="navy"
          onClick={() => onNavigate('inventory')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base font-bold text-navy-900">Sales Overview Chart</h3>
              <p className="text-xs text-slate-500">
                Daily invoice revenue for the selected period (Orange = Today)
              </p>
            </div>
          </div>
          <SalesChart data={salesOverviewData} />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base font-bold text-navy-900">Monthly Sales Summary</h3>
              <p className="text-xs text-slate-500">Last 6 months billing performance</p>
            </div>
          </div>
          <SalesChart
            data={monthlySummary.map((m) => ({
              label: m.label,
              value: Math.round(m.value),
              count: m.count,
            }))}
          />
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-1.5 font-semibold">Month</th>
                  <th className="py-1.5 font-semibold text-right">Bills</th>
                  <th className="py-1.5 font-semibold text-right">Total Sales</th>
                  <th className="py-1.5 font-semibold text-right">Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlySummary.slice(-3).map((m) => (
                  <tr key={m.key}>
                    <td className="py-1.5 font-medium text-navy-900">{m.label}</td>
                    <td className="py-1.5 text-right">{m.count}</td>
                    <td className="py-1.5 text-right font-semibold">
                      {formatCurrency(m.value)}
                    </td>
                    <td className="py-1.5 text-right text-emerald-700">
                      {formatCurrency(m.collected)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Transactions & Top Selling Products */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-navy-900">Recent Transactions</h3>
              <p className="text-xs text-slate-500">Click any invoice to view, print, or export</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-navy-900"
            >
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-400">
              No transactions found in the selected date range.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 border-y border-slate-200">
                    <th className="py-2.5 px-3 font-semibold">Invoice #</th>
                    <th className="py-2.5 px-3 font-semibold">Customer</th>
                    <th className="py-2.5 px-3 font-semibold">Date</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentTransactions.map((inv) => {
                    const status = getPaymentStatus(inv);
                    return (
                      <tr
                        key={inv.id}
                        onClick={() => onPreviewInvoice(inv)}
                        className="hover:bg-sky-50/70 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-3 font-bold text-navy-900">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-slate-800">{inv.customerName}</div>
                          <div className="text-[11px] text-slate-400">{inv.paymentMethod}</div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{formatDate(inv.date)}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-navy-900">
                          {formatCurrency(inv.grandTotal)}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${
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
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-navy-900">Top Selling Products</h3>
              <p className="text-xs text-slate-500">By revenue in selected period</p>
            </div>
          </div>

          {topSellingProducts.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-400">
              No product sales in this period.
            </div>
          ) : (
            <div className="space-y-3">
              {topSellingProducts.map((item, idx) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-navy-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-navy-900 truncate">{item.name}</div>
                      <div className="text-xs text-slate-500">
                        Sold: {item.qty} {item.unit}
                      </div>
                    </div>
                  </div>
                  <div className="text-sm font-extrabold text-brandOrange-600 shrink-0 pl-2">
                    {formatCurrency(item.revenue)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, subtitle, icon: Icon, accent = 'navy', onClick }) {
  const accentStyles = {
    navy: 'bg-navy-50 text-navy-900',
    sky: 'bg-sky-50 text-sky-700',
    orange: 'bg-orange-50 text-brandOrange-600',
    emerald: 'bg-emerald-50 text-emerald-700',
  };

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-start justify-between gap-3 ${
        onClick ? 'cursor-pointer hover:border-sky-300 hover:shadow-sm transition-all' : ''
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="text-2xl font-extrabold text-navy-900 mt-1.5 truncate">{value}</p>
        <p className="text-xs text-slate-500 mt-1 truncate">{subtitle}</p>
      </div>
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${accentStyles[accent]}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
}
