import { X, Download, MessageCircle, CheckCircle2 } from 'lucide-react';
import { formatCurrency } from '../utils/formatCurrency';

export default function InvoiceModal({ bill, items, invoiceUrl, onClose }) {
    if (!bill) return null;

    const whatsappMsg = encodeURIComponent(
        `Your invoice ${bill.invoice_number} – Total: ₹${Number(bill.total_amount).toFixed(2)}.\nDownload: ${invoiceUrl ?? ''}`
    );

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 50,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)', padding: 16,
        }}>
            <div className="dash-card animate-fade-in" style={{ width: '100%', maxWidth: 500, padding: 28, position: 'relative' }}>
                {/* Close */}
                <button onClick={onClose} style={{
                    position: 'absolute', top: 16, right: 16, background: 'none', border: 'none',
                    color: '#9ca3af', cursor: 'pointer',
                }}>
                    <X size={20} />
                </button>

                {/* Header */}
                <div style={{ textAlign: 'center', marginBottom: 24 }}>
                    <div style={{
                        width: 56, height: 56, borderRadius: '50%', background: '#f0fdf4',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 12px', border: '2px solid #dcfce7',
                    }}>
                        <CheckCircle2 size={28} style={{ color: '#16a34a' }} />
                    </div>
                    <h2 style={{ fontSize: 20, fontWeight: 800, color: '#111827', margin: 0 }}>Checkout Complete!</h2>
                    <p style={{ fontSize: 13, color: '#9ca3af', marginTop: 4 }}>Invoice #{bill.invoice_number}</p>
                </div>

                {/* Items */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 200, overflowY: 'auto', marginBottom: 16 }}>
                    {items.map(item => (
                        <div key={item.product_id} style={{
                            display: 'flex', justifyContent: 'space-between', fontSize: 14,
                            padding: '10px 14px', borderRadius: 10, background: '#f9fafb',
                        }}>
                            <span style={{ color: '#374151' }}>{item.product_name} × {item.quantity}</span>
                            <span style={{ fontWeight: 600, color: '#111827' }}>{formatCurrency(item.line_total)}</span>
                        </div>
                    ))}
                </div>

                {/* Totals */}
                <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6b7280' }}>
                        <span>Subtotal</span><span>{formatCurrency(bill.subtotal)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6b7280' }}>
                        <span>Tax ({bill.tax_percent}%)</span><span>{formatCurrency(bill.tax_amount)}</span>
                    </div>
                    <div style={{
                        display: 'flex', justifyContent: 'space-between', fontWeight: 700,
                        fontSize: 16, color: '#111827', borderTop: '1px solid #e5e7eb', paddingTop: 10,
                    }}>
                        <span>Grand Total</span><span style={{ color: '#16a34a' }}>{formatCurrency(bill.total_amount)}</span>
                    </div>
                    <div style={{ fontSize: 12, color: '#9ca3af', textAlign: 'right', textTransform: 'capitalize' }}>
                        Paid via {bill.payment_mode}
                    </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
                    {invoiceUrl && (
                        <a href={invoiceUrl} target="_blank" rel="noopener noreferrer"
                            className="btn-primary" style={{
                                flex: 1, justifyContent: 'center', textDecoration: 'none', display: 'flex',
                            }}>
                            <Download size={16} /> Download PDF
                        </a>
                    )}
                    <a href={`https://wa.me/?text=${whatsappMsg}`} target="_blank" rel="noopener noreferrer"
                        style={{
                            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                            padding: '10px 20px', borderRadius: 10, fontWeight: 600, fontSize: 13,
                            textDecoration: 'none', border: 'none', cursor: 'pointer',
                            background: '#22c55e', color: '#fff', transition: 'all 0.2s',
                        }}>
                        <MessageCircle size={16} /> WhatsApp
                    </a>
                </div>
            </div>
        </div>
    );
}
