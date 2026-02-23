import jsPDF from 'jspdf';
import { supabase } from './supabaseClient';

/**
 * Generates a PDF invoice and uploads to Supabase Storage invoices bucket.
 * @param {object} bill - bill row (invoice_number, subtotal, tax_amount, total_amount, payment_mode)
 * @param {Array}  items - bill_items rows
 * @returns {Promise<string>} Public (signed) URL for the uploaded PDF
 */
export async function generateAndUploadInvoice(bill, items) {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const W = doc.internal.pageSize.getWidth();

    // ── Header ──────────────────────────────────────────────────
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, W, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('VENDOR MANAGEMENT SYSTEM', 14, 18);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Tax Invoice / Receipt', 14, 28);
    doc.text(`Invoice #: ${bill.invoice_number}`, 14, 35);
    doc.text(`Date: ${new Date(bill.created_at).toLocaleDateString('en-IN')}`, W - 14, 35, { align: 'right' });

    // ── Table header ─────────────────────────────────────────────
    let y = 52;
    doc.setFillColor(99, 102, 241);
    doc.rect(14, y, W - 28, 9, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Product', 16, y + 6);
    doc.text('Qty', 120, y + 6);
    doc.text('Unit Price', 140, y + 6);
    doc.text('Total', W - 16, y + 6, { align: 'right' });
    y += 12;

    // ── Table rows ───────────────────────────────────────────────
    doc.setTextColor(30, 41, 59);
    doc.setFont('helvetica', 'normal');
    items.forEach((item, i) => {
        if (i % 2 === 0) {
            doc.setFillColor(241, 245, 249);
            doc.rect(14, y - 4, W - 28, 9, 'F');
        }
        doc.text(item.product_name, 16, y + 2);
        doc.text(String(item.quantity), 120, y + 2);
        doc.text(`₹${Number(item.unit_price).toFixed(2)}`, 140, y + 2);
        doc.text(`₹${Number(item.line_total).toFixed(2)}`, W - 16, y + 2, { align: 'right' });
        y += 9;
    });

    // ── Totals ───────────────────────────────────────────────────
    y += 6;
    doc.setDrawColor(226, 232, 240);
    doc.line(14, y, W - 14, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.text('Subtotal:', W - 60, y);
    doc.text(`₹${Number(bill.subtotal).toFixed(2)}`, W - 16, y, { align: 'right' });
    y += 7;
    doc.text(`Tax (${bill.tax_percent}%):`, W - 60, y);
    doc.text(`₹${Number(bill.tax_amount).toFixed(2)}`, W - 16, y, { align: 'right' });
    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Grand Total:', W - 60, y);
    doc.text(`₹${Number(bill.total_amount).toFixed(2)}`, W - 16, y, { align: 'right' });
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Payment Mode: ${bill.payment_mode.toUpperCase()}`, 14, y);

    // ── Footer ───────────────────────────────────────────────────
    doc.setTextColor(148, 163, 184);
    doc.text('Thank you for your business!', W / 2, 285, { align: 'center' });

    // ── Upload to Supabase Storage ────────────────────────────────
    const pdfBlob = doc.output('blob');
    const filePath = `${bill.id}.pdf`;
    const { error } = await supabase.storage
        .from('invoices')
        .upload(filePath, pdfBlob, { contentType: 'application/pdf', upsert: true });
    if (error) throw error;

    // Signed URL (1 hour)
    const { data } = await supabase.storage
        .from('invoices')
        .createSignedUrl(filePath, 3600);

    // Also trigger browser download
    doc.save(`${bill.invoice_number}.pdf`);

    return data?.signedUrl ?? null;
}
