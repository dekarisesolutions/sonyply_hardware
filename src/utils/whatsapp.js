import { BUSINESS_INFO } from '../data/businessInfo.js';
import { formatCurrencyExact, formatDate, getPaymentStatus } from './formatters.js';

export function buildWhatsAppMessage(invoice) {
  const status = getPaymentStatus(invoice);
  const lines = [
    `*${BUSINESS_INFO.name}* (DEMO)`,
    BUSINESS_INFO.fullAddress,
    '--------------------------------',
    `Hello *${invoice.customerName}*,`,
    `Thank you for shopping with us! Here are your invoice details:`,
    ``,
    `Invoice No: *${invoice.invoiceNumber}*`,
    `Date: ${formatDate(invoice.date)}`,
    `Total Amount: *${formatCurrencyExact(invoice.grandTotal)}*`,
    `Paid: ${formatCurrencyExact(invoice.paidAmount)} | Due: ${formatCurrencyExact(invoice.dueAmount)}`,
    `Payment Status: ${status} (${invoice.paymentMethod})`,
    ``,
    `Note: Please find your invoice PDF attached separately (download the PDF from the billing app and attach it in this WhatsApp chat).`,
    ``,
    `_Generated via SONY PLY & HARDWARE Demo System_`,
  ];
  return lines.join('\n');
}

export function buildWhatsAppUrl(mobile, message) {
  const digits = String(mobile || '').replace(/\D/g, '');
  let phone = '';
  if (digits.length === 10) {
    phone = `91${digits}`;
  } else if (digits.length > 10) {
    phone = digits;
  }
  const encoded = encodeURIComponent(message);
  return phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
