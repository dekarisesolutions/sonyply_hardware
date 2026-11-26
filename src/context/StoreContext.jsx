import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  createInitialDemoProducts,
  createInitialDemoCustomers,
  createInitialDemoInvoices,
} from '../data/demoData';
import { generateNextInvoiceNumber } from '../utils/calculations';
import { round2 } from '../utils/formatters';

const STORAGE_KEYS = {
  PRODUCTS: 'sph_demo_products_v1',
  CUSTOMERS: 'sph_demo_customers_v1',
  INVOICES: 'sph_demo_invoices_v1',
};

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [products, setProducts] = useLocalStorage(STORAGE_KEYS.PRODUCTS, createInitialDemoProducts);
  const [customers, setCustomers] = useLocalStorage(STORAGE_KEYS.CUSTOMERS, createInitialDemoCustomers);
  const [invoices, setInvoices] = useLocalStorage(STORAGE_KEYS.INVOICES, createInitialDemoInvoices);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Products CRUD & stock adjustment
  const addProduct = useCallback(
    (productData) => {
      const newProduct = {
        ...productData,
        id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        purchasePrice: Number(productData.purchasePrice) || 0,
        sellingPrice: Number(productData.sellingPrice) || 0,
        stock: Number(productData.stock) || 0,
        minStock: Number(productData.minStock) || 0,
        isDemo: false,
      };
      setProducts((prev) => [newProduct, ...prev]);
      notify(`Added product "${newProduct.name}" to inventory.`);
      return newProduct;
    },
    [setProducts, notify]
  );

  const updateProduct = useCallback(
    (id, updates) => {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                ...updates,
                purchasePrice: Number(updates.purchasePrice ?? p.purchasePrice) || 0,
                sellingPrice: Number(updates.sellingPrice ?? p.sellingPrice) || 0,
                stock: Number(updates.stock ?? p.stock) || 0,
                minStock: Number(updates.minStock ?? p.minStock) || 0,
              }
            : p
        )
      );
      notify('Product details updated.');
    },
    [setProducts, notify]
  );

  const deleteProduct = useCallback(
    (id) => {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      notify('Product removed from inventory.', 'info');
    },
    [setProducts, notify]
  );

  const adjustProductStock = useCallback(
    (id, mode, quantity, reason = '') => {
      const qty = Number(quantity);
      if (Number.isNaN(qty) || qty < 0) {
        notify('Invalid stock adjustment quantity.', 'error');
        return false;
      }
      let updatedName = '';
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          updatedName = p.name;
          let nextStock = Number(p.stock) || 0;
          if (mode === 'add') nextStock += qty;
          else if (mode === 'reduce') nextStock = Math.max(0, nextStock - qty);
          else if (mode === 'set') nextStock = qty;
          return { ...p, stock: round2(nextStock), lastAdjustmentNote: reason };
        })
      );
      notify(`Stock updated for "${updatedName}".`);
      return true;
    },
    [setProducts, notify]
  );

  // Customers CRUD
  const addCustomer = useCallback(
    (customerData) => {
      const newCustomer = {
        id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: customerData.name.trim(),
        mobile: (customerData.mobile || '').trim(),
        address: (customerData.address || '').trim(),
        createdAt: new Date().toISOString().slice(0, 10),
        isDemo: false,
      };
      setCustomers((prev) => [newCustomer, ...prev]);
      notify(`Customer "${newCustomer.name}" added.`);
      return newCustomer;
    },
    [setCustomers, notify]
  );

  const updateCustomer = useCallback(
    (id, updates) => {
      setCustomers((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
      );
      notify('Customer details updated.');
    },
    [setCustomers, notify]
  );

  const deleteCustomer = useCallback(
    (id) => {
      setCustomers((prev) => prev.filter((c) => c.id !== id));
      notify('Customer deleted.', 'info');
    },
    [setCustomers, notify]
  );

  // Helper to resolve or auto-create customer if needed
  const ensureCustomerForBill = useCallback(
    ({ customerId, customerName, customerMobile }) => {
      if (customerId) {
        const existing = customers.find((c) => c.id === customerId);
        if (existing) return existing.id;
      }
      const trimmedName = (customerName || '').trim();
      const trimmedMobile = (customerMobile || '').trim();
      if (!trimmedName) return null;

      if (trimmedMobile) {
        const matchByPhone = customers.find(
          (c) => c.mobile && c.mobile.replace(/\D/g, '') === trimmedMobile.replace(/\D/g, '')
        );
        if (matchByPhone) return matchByPhone.id;
      }

      const newCust = {
        id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        mobile: trimmedMobile,
        address: 'Deoghar, Jharkhand (Walk-in)',
        createdAt: new Date().toISOString().slice(0, 10),
        isDemo: false,
      };
      setCustomers((prev) => [newCust, ...prev]);
      return newCust.id;
    },
    [customers, setCustomers]
  );

  // Create invoice & reduce inventory
  const createInvoice = useCallback(
    (invoiceInput) => {
      // Aggregate requested quantity per productId
      const requestedMap = new Map();
      for (const item of invoiceInput.items || []) {
        const prevQty = requestedMap.get(item.productId) || 0;
        requestedMap.set(item.productId, prevQty + (Number(item.quantity) || 0));
      }

      // Validate stock
      for (const [productId, reqQty] of requestedMap.entries()) {
        const prod = products.find((p) => p.id === productId);
        if (!prod) {
          return { ok: false, error: 'One of the selected products no longer exists in inventory.' };
        }
        if (reqQty <= 0) {
          return { ok: false, error: `Quantity for "${prod.name}" must be greater than zero.` };
        }
        if (reqQty > Number(prod.stock)) {
          return {
            ok: false,
            error: `Insufficient stock for "${prod.name}". Available: ${prod.stock} ${prod.unit}, Requested: ${reqQty}.`,
          };
        }
      }

      const resolvedCustomerId = ensureCustomerForBill({
        customerId: invoiceInput.customerId,
        customerName: invoiceInput.customerName,
        customerMobile: invoiceInput.customerMobile,
      });

      const invoiceNumber =
        invoiceInput.invoiceNumber || generateNextInvoiceNumber(invoices);

      const newInvoice = {
        ...invoiceInput,
        id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        invoiceNumber,
        customerId: resolvedCustomerId,
        createdAt: new Date().toISOString(),
        isDemo: false,
      };

      // Deduct stock
      setProducts((prev) =>
        prev.map((p) => {
          const used = requestedMap.get(p.id);
          if (!used) return p;
          return { ...p, stock: round2(Math.max(0, Number(p.stock) - used)) };
        })
      );

      setInvoices((prev) => [newInvoice, ...prev]);
      notify(`Invoice ${newInvoice.invoiceNumber} saved and inventory updated.`);
      return { ok: true, invoice: newInvoice };
    },
    [products, invoices, ensureCustomerForBill, setProducts, setInvoices, notify]
  );

  // Update existing invoice & reconcile inventory
  const updateInvoice = useCallback(
    (invoiceId, updatedInput) => {
      const existingInvoice = invoices.find((i) => i.id === invoiceId);
      if (!existingInvoice) {
        return { ok: false, error: 'Invoice not found.' };
      }

      // Calculate restored stock first
      const restoredMap = new Map();
      for (const oldItem of existingInvoice.items || []) {
        restoredMap.set(
          oldItem.productId,
          (restoredMap.get(oldItem.productId) || 0) + (Number(oldItem.quantity) || 0)
        );
      }

      const newRequestedMap = new Map();
      for (const newItem of updatedInput.items || []) {
        newRequestedMap.set(
          newItem.productId,
          (newRequestedMap.get(newItem.productId) || 0) + (Number(newItem.quantity) || 0)
        );
      }

      for (const [productId, reqQty] of newRequestedMap.entries()) {
        const prod = products.find((p) => p.id === productId);
        if (!prod) {
          return { ok: false, error: 'One of the selected products no longer exists in inventory.' };
        }
        const effectiveAvailable = Number(prod.stock) + (restoredMap.get(productId) || 0);
        if (reqQty > effectiveAvailable) {
          return {
            ok: false,
            error: `Insufficient stock for "${prod.name}". Available (with restored): ${effectiveAvailable} ${prod.unit}, Requested: ${reqQty}.`,
          };
        }
      }

      const resolvedCustomerId = ensureCustomerForBill({
        customerId: updatedInput.customerId,
        customerName: updatedInput.customerName,
        customerMobile: updatedInput.customerMobile,
      });

      const updatedInvoice = {
        ...existingInvoice,
        ...updatedInput,
        id: invoiceId,
        customerId: resolvedCustomerId,
        updatedAt: new Date().toISOString(),
      };

      setProducts((prev) =>
        prev.map((p) => {
          const restored = restoredMap.get(p.id) || 0;
          const used = newRequestedMap.get(p.id) || 0;
          if (restored === 0 && used === 0) return p;
          return { ...p, stock: round2(Math.max(0, Number(p.stock) + restored - used)) };
        })
      );

      setInvoices((prev) => prev.map((inv) => (inv.id === invoiceId ? updatedInvoice : inv)));
      notify(`Invoice ${updatedInvoice.invoiceNumber} updated and stock reconciled.`);
      return { ok: true, invoice: updatedInvoice };
    },
    [invoices, products, ensureCustomerForBill, setProducts, setInvoices, notify]
  );

  // Delete invoice & automatically restore inventory
  const deleteInvoice = useCallback(
    (invoiceId) => {
      const target = invoices.find((i) => i.id === invoiceId);
      if (!target) return;

      const restoreMap = new Map();
      for (const item of target.items || []) {
        restoreMap.set(
          item.productId,
          (restoreMap.get(item.productId) || 0) + (Number(item.quantity) || 0)
        );
      }

      setProducts((prev) =>
        prev.map((p) => {
          const qtyToRestore = restoreMap.get(p.id);
          if (!qtyToRestore) return p;
          return { ...p, stock: round2(Number(p.stock) + qtyToRestore) };
        })
      );

      setInvoices((prev) => prev.filter((i) => i.id !== invoiceId));
      notify(`Invoice ${target.invoiceNumber} deleted and stock restored.`, 'info');
    },
    [invoices, setProducts, setInvoices, notify]
  );

  // Settle due payment on an invoice
  const recordInvoicePayment = useCallback(
    (invoiceId, amountToPay, paymentMethod) => {
      const amt = Number(amountToPay);
      if (Number.isNaN(amt) || amt <= 0) {
        notify('Please enter a valid payment amount.', 'error');
        return false;
      }
      let targetNumber = '';
      setInvoices((prev) =>
        prev.map((inv) => {
          if (inv.id !== invoiceId) return inv;
          targetNumber = inv.invoiceNumber;
          const newPaid = round2(Math.min(Number(inv.grandTotal), (Number(inv.paidAmount) || 0) + amt));
          const newDue = round2(Math.max(0, Number(inv.grandTotal) - newPaid));
          return {
            ...inv,
            paidAmount: newPaid,
            dueAmount: newDue,
            paymentMethod: paymentMethod || inv.paymentMethod,
          };
        })
      );
      notify(`Recorded payment of ₹${amt.toFixed(2)} for ${targetNumber}.`);
      return true;
    },
    [setInvoices, notify]
  );

  // Restore full backup
  const restoreBackupData = useCallback(
    ({ products: nextProducts, invoices: nextInvoices, customers: nextCustomers }) => {
      setProducts(nextProducts);
      setInvoices(nextInvoices);
      setCustomers(nextCustomers);
      notify('Backup restored successfully.');
    },
    [setProducts, setInvoices, setCustomers, notify]
  );

  // Reset Demo Data
  const resetDemoData = useCallback(() => {
    setProducts(createInitialDemoProducts());
    setCustomers(createInitialDemoCustomers());
    setInvoices(createInitialDemoInvoices());
    notify('All demo products, customers, and invoices have been reset.', 'info');
  }, [setProducts, setCustomers, setInvoices, notify]);

  const lowStockProducts = useMemo(
    () => products.filter((p) => Number(p.stock) <= Number(p.minStock)),
    [products]
  );

  const nextInvoiceNumber = useMemo(
    () => generateNextInvoiceNumber(invoices),
    [invoices]
  );

  const value = {
    products,
    customers,
    invoices,
    lowStockProducts,
    nextInvoiceNumber,
    toasts,
    notify,
    dismissToast,
    addProduct,
    updateProduct,
    deleteProduct,
    adjustProductStock,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    createInvoice,
    updateInvoice,
    deleteInvoice,
    recordInvoicePayment,
    restoreBackupData,
    resetDemoData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
