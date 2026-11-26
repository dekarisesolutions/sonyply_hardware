import { round2 } from './formatters.js';

export function calculateInvoiceTotals({
  items = [],
  discountType = 'percent',
  discountValue = 0,
  gstRate = 0,
  paidAmount = null,
}) {
  const subtotal = round2(
    items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.rate) || 0), 0)
  );

  const rawDiscount = Number(discountValue) || 0;
  let discountAmount = 0;
  if (discountType === 'percent') {
    const clampedPct = Math.min(Math.max(rawDiscount, 0), 100);
    discountAmount = round2((subtotal * clampedPct) / 100);
  } else {
    discountAmount = round2(Math.min(Math.max(rawDiscount, 0), subtotal));
  }

  const taxableAmount = round2(Math.max(subtotal - discountAmount, 0));
  const gstAmount = round2((taxableAmount * (Number(gstRate) || 0)) / 100);
  const grandTotal = round2(taxableAmount + gstAmount);

  const effectivePaid =
    paidAmount === null || paidAmount === undefined || paidAmount === ''
      ? grandTotal
      : round2(Math.min(Math.max(Number(paidAmount) || 0, 0), grandTotal));
  const dueAmount = round2(Math.max(grandTotal - effectivePaid, 0));

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    gstAmount,
    grandTotal,
    paidAmount: effectivePaid,
    dueAmount,
  };
}

export function generateNextInvoiceNumber(invoices = []) {
  const year = new Date().getFullYear();
  const prefix = `SPH-${year}-`;
  let maxSeq = 0;
  for (const inv of invoices) {
    if (inv.invoiceNumber && inv.invoiceNumber.startsWith(prefix)) {
      const numPart = parseInt(inv.invoiceNumber.slice(prefix.length), 10);
      if (!Number.isNaN(numPart) && numPart > maxSeq) {
        maxSeq = numPart;
      }
    }
  }
  const existingSet = new Set(invoices.map((i) => i.invoiceNumber));
  let nextSeq = maxSeq + 1;
  let candidate = `${prefix}${String(nextSeq).padStart(4, '0')}`;
  while (existingSet.has(candidate)) {
    nextSeq += 1;
    candidate = `${prefix}${String(nextSeq).padStart(4, '0')}`;
  }
  return candidate;
}

export function isDateInRange(dateStr, filterType, customStart = '', customEnd = '') {
  if (!dateStr) return false;
  const target = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(target.getTime())) return false;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (filterType === 'today') {
    return target.getTime() === todayStart.getTime();
  }
  if (filterType === 'week') {
    const weekStart = new Date(todayStart);
    weekStart.setDate(todayStart.getDate() - 6);
    return target >= weekStart && target <= todayStart;
  }
  if (filterType === 'month') {
    return target.getFullYear() === todayStart.getFullYear() && target.getMonth() === todayStart.getMonth();
  }
  if (filterType === 'custom') {
    if (customStart) {
      const start = new Date(customStart + 'T00:00:00');
      if (target < start) return false;
    }
    if (customEnd) {
      const end = new Date(customEnd + 'T00:00:00');
      if (target > end) return false;
    }
    return true;
  }
  return true;
}

export function computeEstimatedInvoiceProfit(invoice, productsMap) {
  let cost = 0;
  for (const item of invoice.items || []) {
    const prod = productsMap.get(item.productId);
    const unitCost =
      item.purchasePrice !== undefined && item.purchasePrice !== null
        ? Number(item.purchasePrice)
        : prod
        ? Number(prod.purchasePrice) || 0
        : 0;
    cost += unitCost * (Number(item.quantity) || 0);
  }
  // Revenue before GST (taxableAmount = subtotal - discount) minus estimated cost of goods
  const revenuePreTax = Number(invoice.taxableAmount ?? invoice.subtotal ?? 0);
  return round2(revenuePreTax - cost);
}
