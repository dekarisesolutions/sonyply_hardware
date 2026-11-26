import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { BUSINESS_INFO } from '../data/businessInfo.js';
import { formatDate, getPaymentStatus } from './formatters.js';

function formatPdfRs(amount) {
  const num = Number(amount) || 0;
  return `Rs. ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function downloadInvoicePdfFromElement(
  element,
  invoiceNumber,
  paperFormat = 'thermal80'
) {
  if (!element) {
    throw new Error('Invoice preview element not ready for PDF rendering.');
  }

  const canvas = await html2canvas(element, {
    scale: 2.5,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
  });

  const imgData = canvas.toDataURL('image/png');

  if (paperFormat === 'thermal80' || paperFormat === 'thermal58') {
    const paperWidthMm = paperFormat === 'thermal58' ? 58 : 80;
    const margin = 2;
    const imgWidth = paperWidthMm - margin * 2;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    const pageHeight = Math.max(imgHeight + margin * 2, 60);

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [paperWidthMm, pageHeight],
    });

    pdf.addImage(imgData, 'PNG', margin, margin, imgWidth, imgHeight);
    pdf.save(`${invoiceNumber || 'Receipt'}-${paperFormat}.pdf`);
    return;
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 8;
  const imgWidth = pageWidth - margin * 2;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = margin;

  pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight);
  heightLeft -= pageHeight - margin * 2;

  while (heightLeft > 0) {
    position = heightLeft - imgHeight + margin;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight);
    heightLeft -= pageHeight - margin * 2;
  }

  pdf.save(`${invoiceNumber || 'Invoice'}.pdf`);
}

export function downloadInvoicePdfProgrammatic(invoice) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = 15;

  pdf.setFillColor(15, 41, 66);
  pdf.rect(0, 0, 210, 32, 'F');

  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(18);
  pdf.setFont('helvetica', 'bold');
  pdf.text(BUSINESS_INFO.name, 14, 14);

  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');
  pdf.text(BUSINESS_INFO.fullAddress, 14, 21);
  pdf.text(`Contact: ${BUSINESS_INFO.demoPhone} | GSTIN: ${BUSINESS_INFO.demoGstin}`, 14, 27);

  pdf.setTextColor(249, 115, 22);
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'bold');
  pdf.text('DEMO INVOICE', 196, 14, { align: 'right' });

  y = 42;
  pdf.setTextColor(15, 41, 66);
  pdf.setFontSize(11);
  pdf.text(`Invoice No: ${invoice.invoiceNumber}`, 14, y);
  pdf.text(`Date: ${formatDate(invoice.date)}`, 196, y, { align: 'right' });

  y += 7;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  pdf.text(`Customer: ${invoice.customerName}`, 14, y);
  pdf.text(`Status: ${getPaymentStatus(invoice)}`, 196, y, { align: 'right' });
  y += 5;
  pdf.text(`Mobile: ${invoice.customerMobile || 'N/A'}`, 14, y);
  pdf.text(`Payment: ${invoice.paymentMethod}`, 196, y, { align: 'right' });

  y += 10;
  pdf.setFillColor(240, 245, 250);
  pdf.rect(14, y - 5, 182, 8, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.text('#', 16, y);
  pdf.text('Item', 24, y);
  pdf.text('Qty & Unit', 105, y);
  pdf.text('Rate', 142, y, { align: 'right' });
  pdf.text('Total', 193, y, { align: 'right' });

  y += 7;
  pdf.setFont('helvetica', 'normal');
  (invoice.items || []).forEach((item, idx) => {
    if (y > 265) {
      pdf.addPage();
      y = 20;
    }
    pdf.text(String(idx + 1), 16, y);
    pdf.text(String(item.name).slice(0, 42), 24, y);
    pdf.text(`${item.quantity} ${item.unit}`, 105, y);
    pdf.text(formatPdfRs(item.rate), 142, y, { align: 'right' });
    pdf.text(formatPdfRs(item.total), 193, y, { align: 'right' });
    y += 6;
  });

  y += 4;
  pdf.line(14, y, 196, y);
  y += 7;
  pdf.text('Subtotal:', 140, y);
  pdf.text(formatPdfRs(invoice.subtotal), 193, y, { align: 'right' });
  y += 6;
  pdf.text('Discount:', 140, y);
  pdf.text(`- ${formatPdfRs(invoice.discountAmount)}`, 193, y, { align: 'right' });
  y += 6;
  pdf.text(`GST (${invoice.gstRate || 0}%):`, 140, y);
  pdf.text(formatPdfRs(invoice.gstAmount), 193, y, { align: 'right' });
  y += 7;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.text('Grand Total:', 140, y);
  pdf.text(formatPdfRs(invoice.grandTotal), 193, y, { align: 'right' });
  y += 6;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  pdf.text('Paid:', 140, y);
  pdf.text(formatPdfRs(invoice.paidAmount), 193, y, { align: 'right' });
  y += 6;
  pdf.text('Due:', 140, y);
  pdf.text(formatPdfRs(invoice.dueAmount), 193, y, { align: 'right' });

  pdf.save(`${invoice.invoiceNumber || 'Invoice'}.pdf`);
}

function autoFitColumns(rows) {
  if (!rows || rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((key) => {
    const maxLen = Math.max(
      key.length,
      ...rows.map((r) => String(r[key] ?? '').length)
    );
    return { wch: Math.min(Math.max(maxLen + 3, 10), 40) };
  });
}

export function exportRowsToExcel(rows, sheetName, fileName) {
  const safeRows = rows.length > 0 ? rows : [{ Message: 'No records available' }];
  const ws = XLSX.utils.json_to_sheet(safeRows);
  ws['!cols'] = autoFitColumns(safeRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
}

export function exportBillsToExcel(invoices, fileName = 'sony-ply-bills.xlsx') {
  const rows = invoices.map((inv) => ({
    'Invoice Number': inv.invoiceNumber,
    Date: inv.date,
    Customer: inv.customerName,
    Mobile: inv.customerMobile || '-',
    Items: (inv.items || []).map((i) => `${i.name} (${i.quantity} ${i.unit})`).join('; '),
    'Subtotal (INR)': Number(inv.subtotal) || 0,
    'Discount (INR)': Number(inv.discountAmount) || 0,
    'GST %': Number(inv.gstRate) || 0,
    'GST Amount (INR)': Number(inv.gstAmount) || 0,
    'Grand Total (INR)': Number(inv.grandTotal) || 0,
    'Paid (INR)': Number(inv.paidAmount) || 0,
    'Due (INR)': Number(inv.dueAmount) || 0,
    'Payment Method': inv.paymentMethod,
    Status: getPaymentStatus(inv),
  }));
  exportRowsToExcel(rows, 'Bills', fileName);
}

export function exportInventoryToExcel(products, fileName = 'sony-ply-inventory.xlsx') {
  const rows = products.map((p) => ({
    SKU: p.sku,
    'Product Name': p.name,
    Brand: p.brand,
    Category: p.category,
    Unit: p.unit,
    'Purchase Price (INR)': Number(p.purchasePrice) || 0,
    'Selling Price (INR)': Number(p.sellingPrice) || 0,
    'Available Stock': Number(p.stock) || 0,
    'Min Stock Alert': Number(p.minStock) || 0,
    'Stock Status':
      Number(p.stock) <= 0
        ? 'Out of Stock'
        : Number(p.stock) <= Number(p.minStock)
        ? 'Low Stock'
        : 'In Stock',
    'Cost Valuation (INR)': (Number(p.purchasePrice) || 0) * (Number(p.stock) || 0),
    'Retail Valuation (INR)': (Number(p.sellingPrice) || 0) * (Number(p.stock) || 0),
  }));
  exportRowsToExcel(rows, 'Inventory', fileName);
}

export function exportReportToPdf({ title, subtitle, columns, rows, summaryLines = [], disclaimer = '', fileName }) {
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  let y = 14;

  pdf.setFillColor(15, 41, 66);
  pdf.rect(0, 0, pageWidth, 24, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.text(`${BUSINESS_INFO.name} — ${title}`, 12, 11);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.text(`${BUSINESS_INFO.fullAddress} | ${subtitle || 'Demo Report'}`, 12, 18);

  y = 32;
  pdf.setTextColor(30, 41, 59);
  if (summaryLines.length > 0) {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.text(summaryLines.join('   |   '), 12, y);
    y += 7;
  }

  if (disclaimer) {
    pdf.setTextColor(180, 83, 9);
    pdf.setFont('helvetica', 'italic');
    pdf.setFontSize(8.5);
    pdf.text(disclaimer, 12, y);
    y += 6;
  }

  const usableWidth = pageWidth - 24;
  const colWidth = usableWidth / Math.max(columns.length, 1);

  const drawHeader = () => {
    pdf.setFillColor(224, 242, 254);
    pdf.rect(12, y - 4.5, usableWidth, 7, 'F');
    pdf.setTextColor(15, 41, 66);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    columns.forEach((col, i) => {
      pdf.text(String(col.label).slice(0, 22), 14 + i * colWidth, y);
    });
    y += 6.5;
  };

  drawHeader();
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  pdf.setTextColor(30, 41, 59);

  rows.forEach((row) => {
    if (y > 192) {
      pdf.addPage();
      y = 16;
      drawHeader();
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.5);
      pdf.setTextColor(30, 41, 59);
    }
    columns.forEach((col, i) => {
      const rawVal = row[col.key] ?? '-';
      const sanitized = String(rawVal).replace(/₹/g, 'Rs. ');
      pdf.text(sanitized.slice(0, 26), 14 + i * colWidth, y);
    });
    y += 5.8;
  });

  pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
}
