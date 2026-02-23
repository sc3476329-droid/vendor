import { useEffect, useState } from 'react';
import { supabase, IS_MOCK } from '../lib/supabaseClient';
import { MOCK_BILLS, MOCK_BILL_ITEMS } from '../lib/mockData';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/formatCurrency';
import { exportCsv } from '../utils/exportCsv';
import { Download, Search, Eye, X, FileText } from 'lucide-react';
import toast from 'react-hot-toast';

function BillDetailModal({ bill, onClose }) {
    const [items, setItems] = useState([]);

    useEffect(() => {
        if (IS_MOCK) {
            setItems(MOCK_BILL_ITEMS.filter(i => i.bill_id === bill.id));
            return;
        }
        supabase.from('bill_items').select('*').eq('bill_id', bill.id).then(({ data }) => setItems(data ?? []));
    }, [bill.id]);

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 50,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)', padding: 16,
        }}>
            <div className="dash-card animate-fade-in" style={{ width: '100%', maxWidth: 500, padding: 28, position: 'relative' }}>
                <button onClick={onClose} style={{
                    position: 'absolute', top: 16, right: 16, background: 'none', border: 'none',
                    color: '#9ca3af', cursor: 'pointer',
                }}><X size={20} /></button>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', marginBottom: 4 }}>
                    Bill #{bill.invoice_number}
                </h2>
                <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 20 }}>
                    {new Date(bill.created_at).toLocaleString('en-IN')}
                </p>

                {/* Items */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 220, overflowY: 'auto', marginBottom: 16 }}>
                    {items.map((i, idx) => (
                        <div key={i.id ?? idx} style={{
                            display: 'flex', justifyContent: 'space-between', fontSize: 14,
                            padding: '10px 14px', borderRadius: 10, background: '#f9fafb',
                        }}>
                            <span style={{ color: '#374151' }}>{i.product_name} × {i.quantity}</span>
                            <span style={{ fontWeight: 600, color: '#111827' }}>{formatCurrency(i.line_total)}</span>
                        </div>
                    ))}
                    {items.length === 0 && <p style={{ color: '#9ca3af', fontSize: 14, textAlign: 'center', padding: 16 }}>No items found</p>}
                </div>

                {/* Totals */}
                <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14 }}>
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
                        <span>Total</span><span style={{ color: '#16a34a' }}>{formatCurrency(bill.total_amount)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#9ca3af' }}>
                        <span>Payment</span><span style={{ textTransform: 'capitalize' }}>{bill.payment_mode}</span>
                    </div>
                </div>

                {bill.invoice_url && (
                    <a href={bill.invoice_url} target="_blank" rel="noopener noreferrer"
                        className="btn-primary" style={{
                            marginTop: 16, width: '100%', justifyContent: 'center', textDecoration: 'none', display: 'flex',
                        }}>
                        <Download size={16} /> Download Invoice PDF
                    </a>
                )}
            </div>
        </div>
    );
}

export default function BillHistory() {
    const { profile } = useAuth();
    const [bills, setBills] = useState(IS_MOCK ? MOCK_BILLS : []);
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState(null);

    useEffect(() => {
        if (IS_MOCK) return;
        supabase.from('bills').select('*').order('created_at', { ascending: false })
            .then(({ data, error }) => { if (!error) setBills(data); });
    }, []);

    const filtered = bills.filter(b =>
        b.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
        b.payment_mode.toLowerCase().includes(search.toLowerCase())
    );

    function handleExport() {
        exportCsv(filtered.map(b => ({
            invoice_number: b.invoice_number,
            date: new Date(b.created_at).toLocaleDateString('en-IN'),
            subtotal: b.subtotal,
            tax: b.tax_amount,
            total: b.total_amount,
            payment_mode: b.payment_mode,
        })), 'bill-history.csv');
        toast.success('CSV exported');
    }

    const totalRevenue = bills.reduce((sum, b) => sum + Number(b.total_amount), 0);

    const paymentBadge = (mode) => {
        const map = {
            cash: 'badge-green',
            upi: 'badge-blue',
            card: 'badge-yellow',
        };
        return map[mode] || 'badge-green';
    };

    return (
        <div style={{ padding: 24, minHeight: '100vh', background: '#f5f6fa' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <div>
                    <h2 style={{ fontSize: 28, fontWeight: 800, color: '#111827', margin: 0 }}>Bill History</h2>
                    <p style={{ fontSize: 14, color: '#9ca3af', marginTop: 4 }}>
                        {bills.length} transaction{bills.length !== 1 ? 's' : ''} · Total: {formatCurrency(totalRevenue)}
                    </p>
                </div>
                {profile?.role === 'owner' && (
                    <button onClick={handleExport} className="btn-primary">
                        <Download size={18} /> Export CSV
                    </button>
                )}
            </div>

            {/* Search */}
            <div style={{ position: 'relative', maxWidth: 340, marginBottom: 20 }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                <input value={search} onChange={e => setSearch(e.target.value)}
                    style={{
                        width: '100%', background: '#fff', border: '1px solid #e5e7eb',
                        borderRadius: 12, padding: '10px 16px 10px 36px', color: '#111827',
                        fontSize: 14, outline: 'none', fontFamily: 'Inter, sans-serif',
                    }}
                    placeholder="Search invoices…"
                    onFocus={e => e.target.style.borderColor = '#16a34a'}
                    onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
            </div>

            {/* Table */}
            <div className="dash-card" style={{ overflow: 'hidden' }}>
                <table style={{ width: '100%', fontSize: 14, borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                            {['Invoice #', 'Date & Time', 'Subtotal', 'Tax', 'Total', 'Payment', 'Actions'].map(h => (
                                <th key={h} style={{
                                    textAlign: 'left', padding: '14px 16px', fontSize: 11,
                                    fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em',
                                    color: '#9ca3af', background: '#f9fafb',
                                }}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.length === 0 ? (
                            <tr><td colSpan={7} style={{ textAlign: 'center', color: '#9ca3af', padding: 40 }}>No bills found</td></tr>
                        ) : filtered.map((b, i) => (
                            <tr key={b.id} className="animate-slide-up" style={{
                                animationDelay: `${i * 0.04}s`,
                                borderBottom: '1px solid #f3f4f6',
                                transition: 'background 0.15s',
                            }}
                                onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                <td style={{ padding: '14px 16px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <FileText size={14} style={{ color: '#16a34a' }} />
                                        <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#16a34a', fontWeight: 600 }}>
                                            {b.invoice_number}
                                        </span>
                                    </div>
                                </td>
                                <td style={{ padding: '14px 16px', color: '#374151', fontSize: 13 }}>
                                    {new Date(b.created_at).toLocaleString('en-IN')}
                                </td>
                                <td style={{ padding: '14px 16px', color: '#374151' }}>{formatCurrency(b.subtotal)}</td>
                                <td style={{ padding: '14px 16px', color: '#6b7280', fontSize: 13 }}>{formatCurrency(b.tax_amount)}</td>
                                <td style={{ padding: '14px 16px', fontWeight: 700, color: '#111827' }}>{formatCurrency(b.total_amount)}</td>
                                <td style={{ padding: '14px 16px' }}>
                                    <span className={`badge ${paymentBadge(b.payment_mode)}`} style={{ textTransform: 'capitalize' }}>
                                        {b.payment_mode}
                                    </span>
                                </td>
                                <td style={{ padding: '14px 16px' }}>
                                    <button onClick={() => setSelected(b)} style={{
                                        background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', transition: 'color 0.2s',
                                    }}
                                        onMouseEnter={e => e.target.style.color = '#16a34a'}
                                        onMouseLeave={e => e.target.style.color = '#9ca3af'}>
                                        <Eye size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {selected && <BillDetailModal bill={selected} onClose={() => setSelected(null)} />}
        </div>
    );
}
