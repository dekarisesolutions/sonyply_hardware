export const BACKUP_SCHEMA_VERSION = 1;

export function createBackupPayload({ products, invoices, customers }) {
  return {
    app: 'SONY PLY & HARDWARE Billing & Inventory Demo',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    counts: {
      products: products.length,
      invoices: invoices.length,
      customers: customers.length,
    },
    data: {
      products,
      invoices,
      customers,
    },
  };
}

export function downloadBackupJson(payload) {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateTag = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sony-ply-hardware-backup-${dateTag}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function validateBackupData(parsed) {
  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'Backup file does not contain a valid JSON object.' };
  }

  const container = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
  const { products, invoices, customers } = container;

  if (!Array.isArray(products) || !Array.isArray(invoices) || !Array.isArray(customers)) {
    return {
      valid: false,
      error: 'Backup JSON must contain arrays for "products", "invoices", and "customers".',
    };
  }

  for (const p of products) {
    if (!p || typeof p !== 'object' || !p.id || !p.name || p.sellingPrice === undefined || p.stock === undefined) {
      return {
        valid: false,
        error: 'One or more product entries are missing required fields (id, name, sellingPrice, stock).',
      };
    }
  }

  for (const inv of invoices) {
    if (
      !inv ||
      typeof inv !== 'object' ||
      !inv.id ||
      !inv.invoiceNumber ||
      !Array.isArray(inv.items) ||
      inv.grandTotal === undefined
    ) {
      return {
        valid: false,
        error: 'One or more invoice entries are missing required fields (id, invoiceNumber, items, grandTotal).',
      };
    }
  }

  for (const c of customers) {
    if (!c || typeof c !== 'object' || !c.id || !c.name) {
      return {
        valid: false,
        error: 'One or more customer entries are missing required fields (id, name).',
      };
    }
  }

  return {
    valid: true,
    data: { products, invoices, customers },
    meta: {
      exportedAt: parsed.exportedAt || null,
      counts: {
        products: products.length,
        invoices: invoices.length,
        customers: customers.length,
      },
    },
  };
}
