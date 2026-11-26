import React, { useState } from 'react';
import {
  LayoutDashboard,
  Receipt,
  Package,
  History,
  Users,
  BarChart3,
  HardDriveDownload,
  Menu,
  X,
  RotateCcw,
  AlertTriangle,
  Store,
} from 'lucide-react';
import { BUSINESS_INFO } from '../data/businessInfo';
import { useStore } from '../context/StoreContext';
import ConfirmDialog from '../components/ConfirmDialog';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'billing', label: 'Billing / POS', icon: Receipt },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'history', label: 'Bill History', icon: History },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'backup', label: 'Backup & Restore', icon: HardDriveDownload },
];

export default function MainLayout({ activePage, onNavigate, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showStoreInfo, setShowStoreInfo] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const { lowStockProducts, resetDemoData } = useStore();

  const handleNavClick = (id) => {
    onNavigate(id);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Mobile/Tablet Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-navy-900 text-white flex flex-col shrink-0 transition-transform duration-200 ease-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="px-5 py-4 border-b border-navy-800 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-brandOrange-500 text-white flex items-center justify-center font-extrabold text-lg shadow-md shrink-0">
              SP
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-sm tracking-tight leading-tight truncate">
                {BUSINESS_INFO.name}
              </div>
              <div className="text-[11px] text-sky-300 truncate">Deoghar, Jharkhand</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-300 hover:text-white p-1"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Demo Status Card */}
        <div className="mx-3 mt-3 px-3 py-2.5 rounded-xl bg-navy-800/80 border border-sky-400/20 text-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-bold text-brandOrange-500">
              <span className="w-2 h-2 rounded-full bg-brandOrange-500 animate-pulse" />
              DEMO MODE
            </span>
            <button
              type="button"
              onClick={() => setShowStoreInfo(true)}
              className="text-sky-300 hover:text-white underline text-[11px]"
            >
              Store Info
            </button>
          </div>
          <p className="text-[11px] text-slate-300 mt-1 leading-snug">
            Interactive presentation with LocalStorage persistence.
          </p>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.id === 'inventory' && lowStockProducts.length > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-brandOrange-500 text-white">
                    {lowStockProducts.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer Actions */}
        <div className="p-3 border-t border-navy-800 space-y-2">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold bg-navy-800 hover:bg-navy-700 text-amber-300 border border-amber-400/20 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Demo Data
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-navy-900 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-extrabold text-navy-900 truncate">
                  {NAV_ITEMS.find((n) => n.id === activePage)?.label || 'Dashboard'}
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-brandOrange-700 border border-orange-200">
                  DEMO DATA
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate hidden sm:block">
                {BUSINESS_INFO.name} • {BUSINESS_INFO.fullAddress}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {lowStockProducts.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('inventory')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-orange-50 text-brandOrange-700 border border-orange-200 hover:bg-orange-100"
                title="View low stock products"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{lowStockProducts.length} Low Stock</span>
                <span className="sm:hidden">{lowStockProducts.length}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-navy-900 hover:bg-navy-800 text-white shadow-sm"
            >
              <Receipt className="w-4 h-4" />
              <span className="hidden sm:inline">New Bill</span>
              <span className="sm:hidden">POS</span>
            </button>
            <button
              type="button"
              onClick={() => setShowStoreInfo(true)}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
              title="Business Details"
              aria-label="Business Details"
            >
              <Store className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Business Info Modal */}
      {showStoreInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="px-5 py-4 bg-navy-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Store className="w-5 h-5 text-brandOrange-500" />
                <h3 className="font-bold text-base">{BUSINESS_INFO.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowStoreInfo(false)}
                className="text-slate-300 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-navy-900 leading-relaxed">
                {BUSINESS_INFO.hindiDescription}
              </div>
              <div className="space-y-1.5 text-slate-700">
                <div>
                  <span className="font-semibold text-navy-900">Address:</span>{' '}
                  {BUSINESS_INFO.fullAddress}
                </div>
                <div>
                  <span className="font-semibold text-navy-900">Demo Phone:</span>{' '}
                  {BUSINESS_INFO.demoPhone}
                </div>
                <div>
                  <span className="font-semibold text-navy-900">Demo Email:</span>{' '}
                  {BUSINESS_INFO.demoEmail}
                </div>
                <div>
                  <span className="font-semibold text-navy-900">Demo GSTIN:</span>{' '}
                  {BUSINESS_INFO.demoGstin}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-orange-50 border border-orange-200 text-xs text-brandOrange-700">
                {BUSINESS_INFO.demoNotice}
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setShowStoreInfo(false)}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-navy-900 text-white hover:bg-navy-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset Demo Data */}
      <ConfirmDialog
        open={confirmReset}
        title="Reset Demo Data?"
        message="This will replace your current products, customers, and invoices in LocalStorage with the original sample demo dataset. Any unsaved changes will be lost unless you downloaded a JSON backup."
        confirmLabel="Reset Demo Data"
        variant="warning"
        onConfirm={() => {
          resetDemoData();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
