import React, { useState, useMemo } from 'react';
import { FileDown, FileSpreadsheet, Info } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { computeEstimatedInvoiceProfit } from '../utils/calculations';
import { formatCurrencyExact, formatDate, round2 } from '../utils/formatters';
import { exportReportToPdf, exportRowsToExcel } from '../utils/exporters';

const REPORT_TABS = [
  { id: 'daily', label: 'Daily Sales' },
  { id: 'weekly', label: 'Weekly Sales' },
  { id: 'monthly', label: 'Monthly Sales' },
  { id: 'product', label: 'Product-wise Sales' },
  { id: 'profit', label: 'Profit Estimate' },
  { id: 'stock', label: 'Stock Report' },
  { id: 'lowstock', label: 'Low-Stock Report' },
  { id: 'customer', label: 'Customer-wise Sales' },
];

function getWeekStart(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return 'Unknown';
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().slice(0, 10);
}

export default function ReportsPage() {
  const { products, invoices, customers, notify } = useStore();
  const [activeTab, setActiveTab] = useState('daily');

  const productsMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const reportData = useMemo(() => {
    if (activeTab === 'daily') {
      const map = new Map();
      for (const inv of invoices) {
        const key = inv.date || 'Unknown';
        const cur = map.get(key) || { date: key, bills: 0, sales: 0, paid: 0, due: 0 };
        cur.bills += 1;
        cur.sales = round2(cur.sales + (Number(inv.grandTotal) || 0));
        cur.paid = round2(cur.paid + (Number(inv.paidAmount) || 0));
        cur.due = round2(cur.due + (Number(inv.dueAmount) || 0));
        map.set(key, cur);
      }
      const rows = Array.from(map.values())
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((r) => ({
          date: formatDate(r.date),
          bills: r.bills,
          sales: formatCurrencyExact(r.sales),
          paid: formatCurrencyExact(r.paid),
          due: formatCurrencyExact(r.due),
        }));
      return {
        title: 'Daily Sales Report',
        columns: [
          { key: 'date', label: 'Date' },
          { key: 'bills', label: 'Bills' },
          { key: 'sales', label: 'Total Sales' },
          { key: 'paid', label: 'Collected' },
          { key: 'due', label: 'Due Balance' },
        ],
        rows,
        summaryLines: [
          `Total Days: ${rows.length}`,
          `Total Bills: ${invoices.length}`,
          `Total Revenue: ${formatCurrencyExact(
            invoices.reduce((s, i) => s + (Number(i.grandTotal) || 0), 0)
          )}`,
        ],
      };
    }

    if (activeTab === 'weekly') {
      const map = new Map();
      for (const inv of invoices) {
        const weekKey = getWeekStart(inv.date);
        const cur = map.get(weekKey) || { weekKey, bills: 0, sales: 0, paid: 0, due: 0 };
        cur.bills += 1;
        cur.sales = round2(cur.sales + (Number(inv.grandTotal) || 0));
        cur.paid = round2(cur.paid + (Number(inv.paidAmount) || 0));
        cur.due = round2(cur.due + (Number(inv.dueAmount) || 0));
        map.set(weekKey, cur);
      }
      const rows = Array.from(map.values())
        .sort((a, b) => b.weekKey.localeCompare(a.weekKey))
        .map((r) => ({
          week: `Week of ${formatDate(r.weekKey)}`,
          bills: r.bills,
          sales: formatCurrencyExact(r.sales),
          paid: formatCurrencyExact(r.paid),
          due: formatCurrencyExact(r.due),
        }));
      return {
        title: 'Weekly Sales Report',
        columns: [
          { key: 'week', label: 'Week Starting' },
          { key: 'bills', label: 'Bills' },
          { key: 'sales', label: 'Total Sales' },
          { key: 'paid', label: 'Collected' },
          { key: 'due', label: 'Due' },
        ],
        rows,
        summaryLines: [`Weeks Covered: ${rows.length}`, `Total Bills: ${invoices.length}`],
      };
    }

    if (activeTab === 'monthly') {
      const map = new Map();
      for (const inv of invoices) {
        const ym = (inv.date || '').slice(0, 7) || 'Unknown';
        const cur = map.get(ym) || { ym, bills: 0, subtotal: 0, gst: 0, sales: 0 };
        cur.bills += 1;
        cur.subtotal = round2(cur.subtotal + (Number(inv.subtotal) || 0));
        cur.gst = round2(cur.gst + (Number(inv.gstAmount) || 0));
        cur.sales = round2(cur.sales + (Number(inv.grandTotal) || 0));
        map.set(ym, cur);
      }
      const rows = Array.from(map.values())
        .sort((a, b) => b.ym.localeCompare(a.ym))
        .map((r) => ({
          month: r.ym,
          bills: r.bills,
          subtotal: formatCurrencyExact(r.subtotal),
          gst: formatCurrencyExact(r.gst),
          sales: formatCurrencyExact(r.sales),
        }));
      return {
        title: 'Monthly Sales Report',
        columns: [
          { key: 'month', label: 'Month (YYYY-MM)' },
          { key: 'bills', label: 'Bills' },
          { key: 'subtotal', label: 'Subtotal' },
          { key: 'gst', label: 'GST' },
          { key: 'sales', label: 'Grand Total' },
        ],
        rows,
        summaryLines: [`Months: ${rows.length}`, `Total Bills: ${invoices.length}`],
      };
    }

    if (activeTab === 'product') {
      const map = new Map();
      for (const inv of invoices) {
        for (const item of inv.items || []) {
          const key = item.productId || item.name;
          const cur = map.get(key) || {
            name: item.name,
            unit: item.unit,
            qty: 0,
            revenue: 0,
          };
          cur.qty = round2(cur.qty + (Number(item.quantity) || 0));
          cur.revenue = round2(cur.revenue + (Number(item.total) || 0));
          map.set(key, cur);
        }
      }
      const rows = Array.from(map.values())
        .sort((a, b) => b.revenue - a.revenue)
        .map((r) => ({
          product: r.name,
          qty: `${r.qty} ${r.unit}`,
          revenue: formatCurrencyExact(r.revenue),
          avgRate: formatCurrencyExact(r.qty > 0 ? r.revenue / r.qty : 0),
        }));
      return {
        title: 'Product-wise Sales Report',
        columns: [
          { key: 'product', label: 'Product Name' },
          { key: 'qty', label: 'Quantity Sold' },
          { key: 'avgRate', label: 'Avg Selling Rate' },
          { key: 'revenue', label: 'Gross Revenue' },
        ],
        rows,
        summaryLines: [`Products Sold: ${rows.length}`],
      };
    }

    if (activeTab === 'profit') {
      let totalRevenuePreTax = 0;
      let totalEstProfit = 0;
      const rows = invoices.map((inv) => {
        const estProfit = computeEstimatedInvoiceProfit(inv, productsMap);
        const revPreTax = Number(inv.taxableAmount ?? inv.subtotal ?? 0);
        const estCost = round2(revPreTax - estProfit);
        totalRevenuePreTax += revPreTax;
        totalEstProfit += estProfit;
        return {
          invoiceNumber: inv.invoiceNumber,
          date: formatDate(inv.date),
          customer: inv.customerName,
          revPreTax: formatCurrencyExact(revPreTax),
          estCost: formatCurrencyExact(estCost),
          estProfit: formatCurrencyExact(estProfit),
        };
      });
      return {
        title: 'Estimated Gross Profit Report',
        disclaimer:
          'ESTIMATE ONLY: Calculated as Pre-Tax Billed Revenue minus Estimated Product Purchase Cost. Does not deduct shop rent, wages, freight, taxes, or accounting adjustments, and is NOT an audited accounting profit.',
        columns: [
          { key: 'invoiceNumber', label: 'Invoice #' },
          { key: 'date', label: 'Date' },
          { key: 'customer', label: 'Customer' },
          { key: 'revPreTax', label: 'Pre-Tax Revenue' },
          { key: 'estCost', label: 'Est. Product Cost' },
          { key: 'estProfit', label: 'Est. Gross Profit' },
        ],
        rows,
        summaryLines: [
          `Pre-Tax Revenue: ${formatCurrencyExact(totalRevenuePreTax)}`,
          `Estimated Gross Profit: ${formatCurrencyExact(totalEstProfit)}`,
        ],
      };
    }

    if (activeTab === 'stock') {
      const rows = products.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category,
        stock: `${p.stock} ${p.unit}`,
        costPrice: formatCurrencyExact(p.purchasePrice),
        sellPrice: formatCurrencyExact(p.sellingPrice),
        valuation: formatCurrencyExact((Number(p.sellingPrice) || 0) * (Number(p.stock) || 0)),
      }));
      const totalVal = products.reduce(
        (s, p) => s + (Number(p.sellingPrice) || 0) * (Number(p.stock) || 0),
        0
      );
      return {
        title: 'Complete Stock Report',
        columns: [
          { key: 'sku', label: 'SKU' },
          { key: 'name', label: 'Product' },
          { key: 'category', label: 'Category' },
          { key: 'stock', label: 'Available' },
          { key: 'costPrice', label: 'Purchase Rate' },
          { key: 'sellPrice', label: 'Selling Rate' },
          { key: 'valuation', label: 'Retail Value' },
        ],
        rows,
        summaryLines: [
          `Total SKUs: ${products.length}`,
          `Total Retail Stock Value: ${formatCurrencyExact(totalVal)}`,
        ],
      };
    }

    if (activeTab === 'lowstock') {
      const lowList = products.filter((p) => Number(p.stock) <= Number(p.minStock));
      const rows = lowList.map((p) => {
        const deficit = Math.max(0, Number(p.minStock) - Number(p.stock));
        return {
          sku: p.sku,
          name: p.name,
          category: p.category,
          current: `${p.stock} ${p.unit}`,
          minStock: `${p.minStock} ${p.unit}`,
          status: Number(p.stock) <= 0 ? 'Out of Stock' : 'Low Stock',
          reorderNote: deficit > 0 ? `Add ${deficit}+ ${p.unit}` : 'At threshold',
        };
      });
      return {
        title: 'Low-Stock Alert Report',
        columns: [
          { key: 'sku', label: 'SKU' },
          { key: 'name', label: 'Product' },
          { key: 'category', label: 'Category' },
          { key: 'current', label: 'Current Stock' },
          { key: 'minStock', label: 'Min Alert' },
          { key: 'status', label: 'Status' },
          { key: 'reorderNote', label: 'Reorder Suggestion' },
        ],
        rows,
        summaryLines: [`Low/Out of Stock Items: ${rows.length}`],
      };
    }

    // customer-wise sales
    const custMap = new Map();
    for (const c of customers) {
      custMap.set(c.id, {
        name: c.name,
        mobile: c.mobile || '-',
        bills: 0,
        total: 0,
        paid: 0,
        due: 0,
      });
    }
    for (const inv of invoices) {
      const key = inv.customerId && custMap.has(inv.customerId) ? inv.customerId : inv.customerName;
      const cur = custMap.get(key) || {
        name: inv.customerName,
        mobile: inv.customerMobile || '-',
        bills: 0,
        total: 0,
        paid: 0,
        due: 0,
      };
      cur.bills += 1;
      cur.total = round2(cur.total + (Number(inv.grandTotal) || 0));
      cur.paid = round2(cur.paid + (Number(inv.paidAmount) || 0));
      cur.due = round2(cur.due + (Number(inv.dueAmount) || 0));
      custMap.set(key, cur);
    }
    const rows = Array.from(custMap.values())
      .sort((a, b) => b.total - a.total)
      .map((r) => ({
        name: r.name,
        mobile: r.mobile,
        bills: r.bills,
        total: formatCurrencyExact(r.total),
        paid: formatCurrencyExact(r.paid),
        due: formatCurrencyExact(r.due),
      }));
    return {
      title: 'Customer-wise Sales Report',
      columns: [
        { key: 'name', label: 'Customer Name' },
        { key: 'mobile', label: 'Mobile' },
        { key: 'bills', label: 'Bills' },
        { key: 'total', label: 'Total Purchase' },
        { key: 'paid', label: 'Paid' },
        { key: 'due', label: 'Due Balance' },
      ],
      rows,
      summaryLines: [`Customers Listed: ${rows.length}`],
    };
  }, [activeTab, invoices, products, customers, productsMap]);

  const handleExportExcel = () => {
    const cleanRows = reportData.rows.map((row) => {
      const mapped = {};
      for (const col of reportData.columns) {
        mapped[col.label] = row[col.key];
      }
      return mapped;
    });
    exportRowsToExcel(
      cleanRows,
      reportData.title,
      `sony-ply-${activeTab}-report.xlsx`
    );
    notify(`Exported ${reportData.title} to Excel.`);
  };

  const handleExportPdf = () => {
    exportReportToPdf({
      title: reportData.title,
      subtitle: 'DEMO DATA Report',
      columns: reportData.columns,
      rows: reportData.rows,
      summaryLines: reportData.summaryLines,
      disclaimer: reportData.disclaimer || '',
      fileName: `sony-ply-${activeTab}-report.pdf`,
    });
    notify(`Downloaded ${reportData.title} as PDF.`);
  };

  return (
    <div className="space-y-5">
      {/* Report Type Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs flex flex-wrap gap-1.5">
        {REPORT_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-navy-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-sky-50 hover:text-navy-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Report Header & Export Buttons */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-navy-900">{reportData.title}</h2>
            <div className="flex flex-wrap gap-3 mt-1 text-xs text-slate-600 font-medium">
              {reportData.summaryLines.map((line) => (
                <span key={line} className="bg-sky-50 text-navy-900 px-2.5 py-1 rounded-lg">
                  {line}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-navy-900"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brandOrange-500 hover:bg-brandOrange-600 text-white text-xs sm:text-sm font-bold shadow-xs"
            >
              <FileDown className="w-4 h-4" />
              Export PDF
            </button>
          </div>
        </div>

        {/* Estimated Profit vs Actual Accounting Profit Disclaimer */}
        {reportData.disclaimer && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong>Estimated Profit vs. Actual Accounting Profit:</strong>{' '}
              {reportData.disclaimer}
            </div>
          </div>
        )}

        {/* Report Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-navy-900 text-white">
                {reportData.columns.map((col) => (
                  <th key={col.key} className="py-3 px-4 font-semibold whitespace-nowrap">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reportData.rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={reportData.columns.length}
                    className="py-10 text-center text-slate-400"
                  >
                    No records found for this report.
                  </td>
                </tr>
              ) : (
                reportData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    {reportData.columns.map((col) => (
                      <td key={col.key} className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                        {row[col.key]}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
