import React from 'react';
import { formatCurrency } from '../utils/formatters';

export default function SalesChart({ data = [], height = 220 }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-sm text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
        No sales data available for the selected range.
      </div>
    );
  }

  const maxValue = Math.max(...data.map((d) => d.value), 100);

  return (
    <div className="w-full">
      <div
        className="flex items-end gap-2 sm:gap-3 pt-6 pb-2 px-1 overflow-x-auto"
        style={{ minHeight: `${height}px` }}
      >
        {data.map((item) => {
          const pct = Math.max(Math.round((item.value / maxValue) * 100), item.value > 0 ? 6 : 2);
          return (
            <div
              key={item.label}
              className="flex-1 min-w-[44px] flex flex-col items-center group"
            >
              <div className="relative w-full flex flex-col items-center justify-end h-40">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 z-10 whitespace-nowrap bg-navy-900 text-white text-[10px] font-semibold px-2 py-1 rounded shadow-md pointer-events-none">
                  {item.label}: {formatCurrency(item.value)} ({item.count} bills)
                </div>
                <div className="text-[10px] font-semibold text-slate-500 mb-1 truncate max-w-full">
                  {item.value > 0 ? formatCurrency(item.value) : '₹0'}
                </div>
                <div
                  className={`w-full max-w-[38px] rounded-t-lg transition-all duration-300 ${
                    item.highlight
                      ? 'bg-gradient-to-t from-brandOrange-600 to-brandOrange-500'
                      : 'bg-gradient-to-t from-navy-900 to-sky-500 group-hover:from-navy-800 group-hover:to-sky-400'
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <div className="mt-2 text-[11px] font-medium text-slate-600 text-center truncate w-full">
                {item.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
