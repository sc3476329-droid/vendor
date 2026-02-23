import { AlertTriangle } from 'lucide-react';
import { formatCurrency } from '../utils/formatCurrency';

export default function LowStockAlert({ products }) {
    if (!products || products.length === 0) return null;

    return (
        <div className="dash-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <AlertTriangle size={18} style={{ color: '#f59e0b' }} />
                <h3 style={{ fontSize: 14, fontWeight: 700, color: '#f59e0b', margin: 0 }}>
                    Low Stock Alert ({products.length})
                </h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
                {products.map(p => (
                    <div key={p.id} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        fontSize: 14, padding: '8px 12px', borderRadius: 10,
                        background: '#fef9c3', border: '1px solid #fde68a',
                    }}>
                        <span style={{ fontWeight: 600, color: '#111827', maxWidth: '60%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {p.name}
                        </span>
                        <span style={{ fontWeight: 700, color: '#dc2626', fontSize: 13 }}>{p.quantity} left</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
