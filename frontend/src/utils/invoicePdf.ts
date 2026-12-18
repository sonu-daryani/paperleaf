import { jsPDF } from 'jspdf';
import type { RequisitionResponse } from '../services/requisitionsApi';

function fromLabel(req: RequisitionResponse): string {
  if (req.fromEntityType === 'branch') {
    const parts = [req.fromBranchCode, req.fromBranchName].filter(Boolean);
    return parts.length ? `Branch ${parts.join(' - ')}` : `Branch #${req.fromBranchId}`;
  }
  const parts = [req.fromSubcentreCode, req.fromSubcentreName].filter(Boolean);
  return parts.length ? `Subcentre ${parts.join(' - ')}` : `Subcentre #${req.fromSubcentreId}`;
}

function toLabel(req: RequisitionResponse): string {
  if (req.toEntityType === 'hq') return 'HQ';
  const parts = [req.toSubcentreCode, req.toSubcentreName].filter(Boolean);
  return parts.length ? `Subcentre ${parts.join(' - ')}` : `Subcentre #${req.toSubcentreId}`;
}

function formatDate(s: string | undefined): string {
  if (!s) return '—';
  try {
    return new Date(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return String(s);
  }
}

/** Build invoice content into a jsPDF document (shared by download and print). */
function buildInvoicePdf(doc: jsPDF, req: RequisitionResponse): void {
  const pageW = doc.internal.pageSize.getWidth();
  let y = 18;

  doc.setFontSize(18);
  doc.text('INVOICE', pageW / 2, y, { align: 'center' });
  y += 10;
  doc.setFontSize(10);
  doc.text('Paperleaf', pageW / 2, y, { align: 'center' });
  y += 8;
  doc.text(`Invoice #: ${req.invoiceNum ?? '—'}`, 14, y);
  doc.text(`Date: ${formatDate(req.invoiceDate ?? req.createdAt)}`, pageW - 14, y, { align: 'right' });
  y += 7;
  doc.text(`Status: ${req.status}`, pageW - 14, y, { align: 'right' });
  y += 7;
  doc.text(`From: ${fromLabel(req)}`, 14, y);
  y += 5;
  doc.text(`To: ${toLabel(req)}`, 14, y);
  y += 10;

  const colW = [15, 25, 25, 35, 45];
  const startX = 14;
  doc.setFont('helvetica', 'bold');
  doc.text('#', startX, y);
  doc.text('Product ID', startX + colW[0], y);
  doc.text('Qty', startX + colW[0] + colW[1], y);
  doc.text('Unit Price', startX + colW[0] + colW[1] + colW[2], y);
  doc.text('Amount (INR)', startX + colW[0] + colW[1] + colW[2] + colW[3], y);
  doc.setFont('helvetica', 'normal');
  y += 6;

  const items = req.items ?? [];
  items.forEach((item, idx) => {
    const amount = (item.unitPrice ?? 0) * item.quantity;
    doc.text(String(idx + 1), startX, y);
    doc.text(String(item.productId), startX + colW[0], y);
    doc.text(String(item.quantity), startX + colW[0] + colW[1], y);
    doc.text((item.unitPrice ?? 0).toFixed(2), startX + colW[0] + colW[1] + colW[2], y);
    doc.text(amount.toFixed(2), startX + colW[0] + colW[1] + colW[2] + colW[3], y);
    y += 5;
  });

  y += 3;
  const subtotal = items.reduce((sum, it) => sum + (it.unitPrice ?? 0) * it.quantity, 0);
  doc.text('Subtotal:', startX + colW[0] + colW[1] + colW[2], y);
  doc.text(subtotal.toFixed(2), startX + colW[0] + colW[1] + colW[2] + colW[3], y);
  y += 5;
  doc.text('Adjustment:', startX + colW[0] + colW[1] + colW[2], y);
  doc.text((req.adjustment ?? 0).toFixed(2), startX + colW[0] + colW[1] + colW[2] + colW[3], y);
  y += 6;
  doc.setFont('helvetica', 'bold');
  const grandTotal = subtotal + (req.adjustment ?? 0);
  doc.text('Grand Total (INR):', startX + colW[0] + colW[1] + colW[2], y);
  doc.text(grandTotal.toFixed(2), startX + colW[0] + colW[1] + colW[2] + colW[3], y);
  doc.setFont('helvetica', 'normal');
}

/**
 * Generate and download invoice as PDF for a requisition.
 */
export function downloadRequisitionInvoicePdf(req: RequisitionResponse): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  buildInvoicePdf(doc, req);
  const filename = `invoice-${req.invoiceNum ?? req.id}.pdf`;
  doc.save(filename);
}

/**
 * Generate invoice PDF and open the browser print dialog (no download).
 */
export function printRequisitionInvoicePdf(req: RequisitionResponse): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  buildInvoicePdf(doc, req);
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const printWindow = window.open(url, '_blank');
  if (printWindow) {
    printWindow.onload = () => {
      printWindow.print();
      URL.revokeObjectURL(url);
    };
    // Fallback: some browsers don't fire onload for PDF
    setTimeout(() => {
      try {
        printWindow.print();
      } finally {
        URL.revokeObjectURL(url);
      }
    }, 500);
  } else {
    URL.revokeObjectURL(url);
    // Popup blocked: fall back to download
    doc.save(`invoice-${req.invoiceNum ?? req.id}.pdf`);
  }
}
