import { useEffect, useState } from 'react';
import { supabase, IS_MOCK } from '../lib/supabaseClient';
import { MOCK_PRODUCTS, MOCK_VENDORS } from '../lib/mockData';
import { useAuth } from '../context/AuthContext';
import { Plus, Pencil, Trash2, X, Search, QrCode, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import QRCodeModal from '../components/QRCodeModal';

const AVATAR_COLORS = ['#16a34a', '#7c3aed', '#2563eb', '#ea580c', '#dc2626'];

function ProductModal({ product, vendors, onClose, onSaved }) {
    const { profile } = useAuth();
    const [form, setForm] = useState(product ?? {
        name: '', category: '', price: '', quantity: '', low_stock_threshold: 5,
        vendor_id: vendors[0]?.id ?? '', is_active: true
    });
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setLoading(true);
        try {
            if (IS_MOCK) {
                await new Promise(r => setTimeout(r, 500));
                const vendor = vendors.find(v => v.id === form.vendor_id);
                const saved = {
                    ...form,
                    id: product?.id ?? `p-${Date.now()}`,
                    price: Number(form.price),
                    quantity: Number(form.quantity),
                    low_stock_threshold: Number(form.low_stock_threshold),
                    qr_code_url: null,
                    is_active: true,
                    created_at: new Date().toISOString(),
                    vendors: { name: vendor?.name ?? '' },
                };
                toast.success(product ? 'Product updated (demo)' : 'Product created (demo) — QR generation requires Supabase');
                onSaved(saved);
                return;
            }
            const { generateAndUploadQR } = await import('../lib/qrGenerator');
            let savedId = product?.id;
            if (product) {
                const { error } = await supabase.from('products').update({
                    name: form.name, category: form.category, price: Number(form.price),
                    quantity: Number(form.quantity), low_stock_threshold: Number(form.low_stock_threshold),
                    vendor_id: form.vendor_id, is_active: form.is_active
                }).eq('id', product.id);
                if (error) throw error;
            } else {
                const { data, error } = await supabase.from('products').insert({
                    name: form.name, category: form.category, price: Number(form.price),
                    quantity: Number(form.quantity), low_stock_threshold: Number(form.low_stock_threshold),
                    vendor_id: form.vendor_id, is_active: true, created_by: profile.id
                }).select().single();
                if (error) throw error;
                savedId = data.id;
                // Generate and upload QR code for the new product
                try {
                    const qrUrl = await generateAndUploadQR(savedId);
                    await supabase.from('products').update({ qr_code_url: qrUrl }).eq('id', savedId);
                    toast.success('Product created with QR code! 🎉');
                } catch (qrErr) {
                    console.error('QR generation failed:', qrErr);
                    toast.success('Product created (QR code will be available in view)');
                }
            }
            if (product) toast.success('Product updated');
            onSaved();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    }

    const inputStyle = {
        width: '100%',
        background: '#f9fafb',
        border: '1px solid #e5e7eb',
        borderRadius: 12,
        padding: '10px 16px',
        color: '#111827',
        fontSize: 14,
        outline: 'none',
        fontFamily: 'Inter, sans-serif',
        transition: 'border-color 0.2s',
    };

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 50,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)', padding: 16,
        }}>
            <div className="dash-card animate-fade-in" style={{ width: '100%', maxWidth: 520, padding: 28, position: 'relative' }}>
                <button onClick={onClose} style={{
                    position: 'absolute', top: 16, right: 16, background: 'none', border: 'none',
                    color: '#9ca3af', cursor: 'pointer', transition: 'color 0.2s',
                }}><X size={20} /></button>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', marginBottom: 20 }}>
                    {product ? 'Edit Product' : 'Add Product'}
                </h2>
                <form onSubmit={handleSubmit}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                        <div style={{ gridColumn: 'span 2' }}>
                            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Product Name</label>
                            <input type="text" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                                style={inputStyle} placeholder="Whole Milk 1L"
                                onFocus={e => e.target.style.borderColor = '#16a34a'}
                                onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Category</label>
                            <input type="text" required value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                                style={inputStyle} placeholder="Dairy"
                                onFocus={e => e.target.style.borderColor = '#16a34a'}
                                onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Vendor</label>
                            <select value={form.vendor_id} onChange={e => setForm(f => ({ ...f, vendor_id: e.target.value }))} required
                                style={{ ...inputStyle, cursor: 'pointer' }}>
                                <option value="">Select vendor…</option>
                                {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Price (₹)</label>
                            <input type="number" required min="0" step="0.01" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                                style={inputStyle} placeholder="55.00"
                                onFocus={e => e.target.style.borderColor = '#16a34a'}
                                onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Quantity (Stock)</label>
                            <input type="number" required min="0" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))}
                                style={inputStyle} placeholder="100"
                                onFocus={e => e.target.style.borderColor = '#16a34a'}
                                onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Low Stock Alert At</label>
                            <input type="number" required min="1" value={form.low_stock_threshold} onChange={e => setForm(f => ({ ...f, low_stock_threshold: e.target.value }))}
                                style={inputStyle} placeholder="5"
                                onFocus={e => e.target.style.borderColor = '#16a34a'}
                                onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
                        </div>
                        {product && (
                            <div style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: 10 }}>
                                <input type="checkbox" id="is_active" checked={form.is_active}
                                    onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))}
                                    style={{ width: 16, height: 16, accentColor: '#16a34a' }} />
                                <label htmlFor="is_active" style={{ fontSize: 13, color: '#374151' }}>Active (visible in billing)</label>
                            </div>
                        )}
                    </div>
                    <button type="submit" disabled={loading} className="btn-primary" style={{
                        width: '100%', marginTop: 20, padding: '12px 20px', justifyContent: 'center',
                        opacity: loading ? 0.6 : 1,
                    }}>
                        {loading ? 'Saving…' : product ? 'Save Changes' : 'Create Product'}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default function Products() {
    const [products, setProducts] = useState(IS_MOCK ? MOCK_PRODUCTS : []);
    const [vendors, setVendors] = useState(IS_MOCK ? MOCK_VENDORS : []);
    const [search, setSearch] = useState('');
    const [modal, setModal] = useState(null);
    const [qrModal, setQrModal] = useState(null); // product to show QR for

    async function fetchData() {
        if (IS_MOCK) return;
        const [prods, vends] = await Promise.all([
            supabase.from('products').select('*, vendors(name)').order('created_at', { ascending: false }),
            supabase.from('vendors').select('id, name'),
        ]);
        if (!prods.error) setProducts(prods.data);
        if (!vends.error) setVendors(vends.data);
    }

    useEffect(() => { fetchData(); }, []);

    function handleSaved(savedProduct) {
        if (IS_MOCK && savedProduct) {
            setProducts(prev => {
                const idx = prev.findIndex(p => p.id === savedProduct.id);
                if (idx >= 0) { const next = [...prev]; next[idx] = savedProduct; return next; }
                return [savedProduct, ...prev];
            });
        } else {
            fetchData();
        }
        setModal(null);
    }

    function handleDelete(id) {
        if (!confirm('Delete this product?')) return;
        if (IS_MOCK) {
            setProducts(prev => prev.filter(p => p.id !== id));
            toast.success('Product deleted (demo)');
            return;
        }
        supabase.from('products').delete().eq('id', id).then(({ error }) => {
            if (error) toast.error(error.message);
            else { toast.success('Product deleted'); fetchData(); }
        });
    }

    const filtered = products.filter(p =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div style={{ padding: 24, minHeight: '100vh', background: '#f5f6fa' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <div>
                    <h2 style={{ fontSize: 28, fontWeight: 800, color: '#111827', margin: 0 }}>Products</h2>
                    <p style={{ fontSize: 14, color: '#9ca3af', marginTop: 4 }}>
                        {products.length} product{products.length !== 1 ? 's' : ''} in catalogue
                    </p>
                </div>
                <button onClick={() => setModal('add')} className="btn-primary">
                    <Plus size={18} /> Add Product
                </button>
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
                    placeholder="Search products…"
                    onFocus={e => e.target.style.borderColor = '#16a34a'}
                    onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
            </div>

            {/* Table */}
            <div className="dash-card" style={{ overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', fontSize: 14, borderCollapse: 'collapse', minWidth: 800 }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                                {['Product', 'Category', 'Vendor', 'Price', 'Stock', 'QR Code', 'Status', 'Actions'].map(h => (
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
                                <tr><td colSpan={8} style={{ textAlign: 'center', color: '#9ca3af', padding: 40 }}>No products found</td></tr>
                            ) : filtered.map((p, i) => {
                                const isLow = p.quantity <= p.low_stock_threshold;
                                return (
                                    <tr key={p.id} className="animate-slide-up" style={{
                                        animationDelay: `${i * 0.03}s`,
                                        borderBottom: '1px solid #f3f4f6',
                                        transition: 'background 0.15s',
                                    }}
                                        onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                        <td style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
                                            <div className="team-avatar" style={{
                                                background: AVATAR_COLORS[i % AVATAR_COLORS.length], width: 32, height: 32, fontSize: 12,
                                            }}>{p.name[0]}</div>
                                            <span style={{ fontWeight: 600, color: '#111827' }}>{p.name}</span>
                                        </td>
                                        <td style={{ padding: '14px 16px' }}>
                                            <span className="badge badge-blue">{p.category}</span>
                                        </td>
                                        <td style={{ padding: '14px 16px', color: '#6b7280', fontSize: 13 }}>{p.vendors?.name}</td>
                                        <td style={{ padding: '14px 16px', fontWeight: 600, color: '#111827' }}>₹{Number(p.price).toFixed(2)}</td>
                                        <td style={{ padding: '14px 16px' }}>
                                            <span style={{ fontWeight: 700, color: isLow ? '#dc2626' : '#16a34a' }}>{p.quantity}</span>
                                            {isLow && <span style={{ marginLeft: 6, fontSize: 11, color: '#dc2626' }}>⚠ Low</span>}
                                        </td>
                                        <td style={{ padding: '14px 16px' }}>
                                            <button onClick={() => setQrModal(p)} style={{
                                                display: 'flex', alignItems: 'center', gap: 6,
                                                padding: '6px 12px', borderRadius: 8,
                                                background: '#f0fdf4', border: '1px solid #bbf7d0',
                                                color: '#15803d', fontSize: 12, fontWeight: 600,
                                                cursor: 'pointer', transition: 'all 0.2s',
                                                fontFamily: 'Inter, sans-serif',
                                            }}
                                                onMouseEnter={e => {
                                                    e.currentTarget.style.background = '#dcfce7';
                                                    e.currentTarget.style.borderColor = '#86efac';
                                                }}
                                                onMouseLeave={e => {
                                                    e.currentTarget.style.background = '#f0fdf4';
                                                    e.currentTarget.style.borderColor = '#bbf7d0';
                                                }}>
                                                <QrCode size={14} /> View QR
                                            </button>
                                        </td>
                                        <td style={{ padding: '14px 16px' }}>
                                            <span className={`badge ${p.is_active ? 'badge-green' : 'badge-red'}`}>
                                                {p.is_active ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td style={{ padding: '14px 16px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <button onClick={() => setModal(p)} style={{
                                                    background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', transition: 'color 0.2s',
                                                }}
                                                    onMouseEnter={e => e.target.style.color = '#16a34a'}
                                                    onMouseLeave={e => e.target.style.color = '#9ca3af'}>
                                                    <Pencil size={15} />
                                                </button>
                                                <button onClick={() => handleDelete(p.id)} style={{
                                                    background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', transition: 'color 0.2s',
                                                }}
                                                    onMouseEnter={e => e.target.style.color = '#dc2626'}
                                                    onMouseLeave={e => e.target.style.color = '#9ca3af'}>
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {modal && (
                <ProductModal
                    product={modal === 'add' ? null : modal}
                    vendors={vendors}
                    onClose={() => setModal(null)}
                    onSaved={handleSaved}
                />
            )}

            {qrModal && (
                <QRCodeModal
                    product={qrModal}
                    onClose={() => setQrModal(null)}
                />
            )}
        </div>
    );
}
