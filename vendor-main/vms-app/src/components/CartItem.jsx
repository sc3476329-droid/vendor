import { Minus, Plus, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/formatCurrency';

export default function CartItem({ item }) {
    const { removeItem, updateQty } = useCart();

    const btnStyle = {
        width: 28, height: 28, borderRadius: 8, display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        border: '1px solid #e5e7eb', background: '#f9fafb',
        cursor: 'pointer', transition: 'all 0.2s', color: '#374151',
    };

    return (
        <div style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: 12, borderRadius: 12, background: '#f9fafb',
            border: '1px solid #e5e7eb',
        }}>
            <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 600, color: '#111827', fontSize: 14, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.name}
                </p>
                <p style={{ color: '#16a34a', fontSize: 12, fontWeight: 600, margin: '2px 0 0' }}>
                    {formatCurrency(item.price)} each
                </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button onClick={() => updateQty(item.id, item.cartQty - 1)} style={btnStyle}
                    onMouseEnter={e => e.currentTarget.style.borderColor = '#16a34a'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = '#e5e7eb'}>
                    <Minus size={12} />
                </button>
                <span style={{ width: 24, textAlign: 'center', fontSize: 14, fontWeight: 700, color: '#111827' }}>{item.cartQty}</span>
                <button onClick={() => updateQty(item.id, item.cartQty + 1)}
                    disabled={item.cartQty >= item.quantity}
                    style={{ ...btnStyle, opacity: item.cartQty >= item.quantity ? 0.4 : 1, cursor: item.cartQty >= item.quantity ? 'not-allowed' : 'pointer' }}
                    onMouseEnter={e => { if (item.cartQty < item.quantity) e.currentTarget.style.borderColor = '#16a34a'; }}
                    onMouseLeave={e => e.currentTarget.style.borderColor = '#e5e7eb'}>
                    <Plus size={12} />
                </button>
            </div>

            <div style={{ textAlign: 'right', minWidth: 70 }}>
                <p style={{ fontWeight: 700, color: '#111827', fontSize: 14, margin: 0 }}>{formatCurrency(item.price * item.cartQty)}</p>
            </div>

            <button onClick={() => removeItem(item.id)}
                style={{ background: 'none', border: 'none', color: '#d1d5db', cursor: 'pointer', transition: 'color 0.2s', marginLeft: 4 }}
                onMouseEnter={e => e.target.style.color = '#dc2626'}
                onMouseLeave={e => e.target.style.color = '#d1d5db'}>
                <Trash2 size={15} />
            </button>
        </div>
    );
}
