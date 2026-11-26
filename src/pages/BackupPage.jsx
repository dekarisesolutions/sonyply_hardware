import React, { useState, useRef } from 'react';
import {
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  ShieldCheck,
  Database,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  createBackupPayload,
  downloadBackupJson,
  validateBackupData,
} from '../utils/backup';
import ConfirmDialog from '../components/ConfirmDialog';

export default function BackupPage() {
  const {
    products,
    invoices,
    customers,
    restoreBackupData,
    resetDemoData,
    notify,
  } = useStore();

  const fileInputRef = useRef(null);
  const [pendingRestore, setPendingRestore] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleDownloadBackup = () => {
    const payload = createBackupPayload({ products, invoices, customers });
    downloadBackupJson(payload);
    notify('Full local JSON backup downloaded.');
  };

  const handleFileChange = (e) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(String(event.target?.result || ''));
        const validation = validateBackupData(parsed);
        if (!validation.valid) {
          setUploadError(validation.error);
          notify(validation.error, 'error');
        } else {
          setPendingRestore({
            fileName: file.name,
            ...validation,
          });
        }
      } catch {
        const msg = 'Selected file is not valid JSON.';
        setUploadError(msg);
        notify(msg, 'error');
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Current Local Storage Snapshot */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-navy-900">
              Local System Backup &amp; Restore
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              All data is stored locally in your browser&apos;s LocalStorage. Export a JSON backup
              anytime or restore from a saved backup file without any internet server.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Products</div>
            <div className="text-2xl font-extrabold text-navy-900 mt-1">{products.length}</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Invoices</div>
            <div className="text-2xl font-extrabold text-navy-900 mt-1">{invoices.length}</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Customers</div>
            <div className="text-2xl font-extrabold text-navy-900 mt-1">{customers.length}</div>
          </div>
        </div>
      </div>

      {/* Backup & Restore Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Export JSON */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full">
              <ShieldCheck className="w-4 h-4" />
              Complete Export
            </div>
            <h3 className="text-base font-extrabold text-navy-900">
              Download Application Backup (JSON)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Exports all products, invoices, and customer records into a single portable{' '}
              <code>.json</code> file on your device.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadBackup}
            className="w-full py-3 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm"
          >
            <Download className="w-4 h-4" />
            Download Full Backup (.json)
          </button>
        </div>

        {/* Restore JSON */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brandOrange-700 bg-orange-50 px-2.5 py-1 rounded-full">
              <Upload className="w-4 h-4" />
              Validated Restore
            </div>
            <h3 className="text-base font-extrabold text-navy-900">
              Restore Data from JSON Backup
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Upload a previously exported backup file. The structure is validated before asking
              you to confirm replacing existing data.
            </p>
            {uploadError && (
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
              id="backup-upload-input"
            />
            <label
              htmlFor="backup-upload-input"
              className="w-full py-3 px-4 rounded-xl bg-brandOrange-500 hover:bg-brandOrange-600 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Select Backup File (.json)
            </label>
          </div>
        </div>
      </div>

      {/* Reset Demo Data Card */}
      <div className="bg-amber-50 rounded-2xl border border-amber-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-extrabold text-navy-900">
            Restore Default Demo Presentation Data
          </h3>
          <p className="text-xs text-slate-700">
            Resets products (all 14 sample hardware &amp; plywood items), 4 demo customers, and 5
            sample invoices back to their initial demonstration state.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-bold shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Demo Data
        </button>
      </div>

      {/* Confirm Restore Dialog */}
      <ConfirmDialog
        open={Boolean(pendingRestore)}
        title="Replace Existing Data with Backup?"
        message={
          pendingRestore ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-emerald-700 font-semibold text-xs">
                <CheckCircle2 className="w-4 h-4" />
                <span>Backup file &quot;{pendingRestore.fileName}&quot; passed validation.</span>
              </div>
              <p>
                Restoring will replace all current LocalStorage records with:{' '}
                <strong>{pendingRestore.meta.counts.products} products</strong>,{' '}
                <strong>{pendingRestore.meta.counts.invoices} invoices</strong>, and{' '}
                <strong>{pendingRestore.meta.counts.customers} customers</strong>.
              </p>
            </div>
          ) : (
            ''
          )
        }
        confirmLabel="Confirm & Restore"
        variant="warning"
        onConfirm={() => {
          if (pendingRestore) {
            restoreBackupData(pendingRestore.data);
          }
          setPendingRestore(null);
        }}
        onCancel={() => setPendingRestore(null)}
      />

      {/* Confirm Reset Dialog */}
      <ConfirmDialog
        open={confirmReset}
        title="Reset Demo Data?"
        message="This will overwrite all current data in LocalStorage with the initial sample demo dataset. Make sure you have downloaded a backup if you want to keep your changes."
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
