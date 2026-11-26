import React, { useState } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import MainLayout from './layouts/MainLayout';
import DashboardPage from './pages/DashboardPage';
import BillingPage from './pages/BillingPage';
import InventoryPage from './pages/InventoryPage';
import BillHistoryPage from './pages/BillHistoryPage';
import CustomersPage from './pages/CustomersPage';
import ReportsPage from './pages/ReportsPage';
import BackupPage from './pages/BackupPage';
import ToastContainer from './components/ToastContainer';
import InvoicePreviewModal from './components/InvoicePreviewModal';
import WhatsAppShareModal from './components/WhatsAppShareModal';
import { downloadInvoicePdfProgrammatic } from './utils/exporters';

function AppShell() {
  const [activePage, setActivePage] = useState('dashboard');
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const [whatsAppInvoice, setWhatsAppInvoice] = useState(null);
  const { notify } = useStore();

  const handleEditInvoice = (invoice) => {
    setEditingInvoice(invoice);
    setActivePage('billing');
  };

  const handleNavigate = (pageId) => {
    if (pageId !== 'billing') {
      setEditingInvoice(null);
    }
    setActivePage(pageId);
  };

  const handleDownloadPdfFromWhatsApp = (invoice) => {
    // Open preview or generate programmatic PDF immediately so user can attach it
    downloadInvoicePdfProgrammatic(invoice);
    notify(`Downloaded ${invoice.invoiceNumber}.pdf — attach it manually in WhatsApp.`);
  };

  return (
    <MainLayout activePage={activePage} onNavigate={handleNavigate}>
      {activePage === 'dashboard' && (
        <DashboardPage
          onNavigate={handleNavigate}
          onPreviewInvoice={(inv) => setPreviewInvoice(inv)}
        />
      )}
      {activePage === 'billing' && (
        <BillingPage
          editingInvoice={editingInvoice}
          onClearEditing={() => setEditingInvoice(null)}
          onPreviewInvoice={(inv) => setPreviewInvoice(inv)}
          onShareWhatsApp={(inv) => setWhatsAppInvoice(inv)}
        />
      )}
      {activePage === 'inventory' && <InventoryPage />}
      {activePage === 'history' && (
        <BillHistoryPage
          onPreviewInvoice={(inv) => setPreviewInvoice(inv)}
          onShareWhatsApp={(inv) => setWhatsAppInvoice(inv)}
          onEditInvoice={handleEditInvoice}
        />
      )}
      {activePage === 'customers' && (
        <CustomersPage onPreviewInvoice={(inv) => setPreviewInvoice(inv)} />
      )}
      {activePage === 'reports' && <ReportsPage />}
      {activePage === 'backup' && <BackupPage />}

      <InvoicePreviewModal
        open={Boolean(previewInvoice)}
        invoice={previewInvoice}
        onClose={() => setPreviewInvoice(null)}
        onShareWhatsApp={(inv) => {
          setPreviewInvoice(null);
          setWhatsAppInvoice(inv);
        }}
      />

      <WhatsAppShareModal
        open={Boolean(whatsAppInvoice)}
        invoice={whatsAppInvoice}
        onClose={() => setWhatsAppInvoice(null)}
        onDownloadPdf={handleDownloadPdfFromWhatsApp}
      />

      <ToastContainer />
    </MainLayout>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
