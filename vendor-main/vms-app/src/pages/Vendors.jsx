import { useEffect, useState } from 'react';
import { supabase, IS_MOCK } from '../lib/supabaseClient';
import { MOCK_VENDORS } from '../lib/mockData';
import { useAuth } from '../context/AuthContext';
import { Plus, Pencil, Trash2, X, Search, MapPin, Phone } from 'lucide-react';
import toast from 'react-hot-toast';

const AVATAR_COLORS = ['#16a34a', '#7c3aed', '#2563eb', '#ea580c', '#dc2626'];

function VendorModal({ vendor, onClose, onSaved }) {
    const { profile } = useAuth();
    const [form, setForm] = useState(vendor ?? { name: '', contact: '', address: '' });
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setLoading(true);
        try {
            if (IS_MOCK) {
                await new Promise(r => setTimeout(r, 400));
                toast.success(vendor ? 'Vendor updated (demo)' : 'Vendor added (demo)');
                onSaved({
                    ...form,
                    id: vendor?.id ?? `v-${Date.now()}`,
                    created_by: profile.id,
                    created_at: new Date().toISOString(),
                });
                return;
            }
            if (vendor) {
                const { error } = await supabase.from('vendors').update({ name: form.name, contact: form.contact, address: form.address }).eq('id', vendor.id);
                if (error) throw error;
                toast.success('Vendor updated');
            } else {
                const { error } = await supabase.from('vendors').insert({ ...form, created_by: profile.id });
                if (error) throw error;
                toast.success('Vendor added');
            }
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
            <div className="dash-card animate-fade-in" style={{ width: '100%', maxWidth: 440, padding: 28, position: 'relative' }}>
                <button onClick={onClose} style={{
                    position: 'absolute', top: 16, right: 16, background: 'none', border: 'none',
                    color: '#9ca3af', cursor: 'pointer',
                }}><X size={20} /></button>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', marginBottom: 20 }}>
                    {vendor ? 'Edit Vendor' : 'Add Vendor'}
                </h2>
                <form onSubmit={handleSubmit}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {[
                            ['name', 'Vendor Name', 'Fresh Farms Co.'],
                            ['contact', 'Contact (Phone/Email)', '+91-9876543210'],
                            ['address', 'Address (optional)', 'Mumbai, MH'],
                        ].map(([key, label, ph]) => (
                            <div key={key}>
                                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>{label}</label>
                                <input type="text" value={form[key] ?? ''} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                                    required={key !== 'address'}
                                    style={inputStyle}
                                    placeholder={ph}
                                    onFocus={e => e.target.style.borderColor = '#16a34a'}
                                    onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
                            </div>
                        ))}
                    </div>
                    <button type="submit" disabled={loading} className="btn-primary" style={{
                        width: '100%', marginTop: 20, padding: '12px 20px', justifyContent: 'center',
                        opacity: loading ? 0.6 : 1,
                    }}>
                        {loading ? 'Saving…' : 'Save Vendor'}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default function Vendors() {
    const [vendors, setVendors] = useState(IS_MOCK ? MOCK_VENDORS : []);
    const [search, setSearch] = useState('');
    const [modal, setModal] = useState(null);

    async function fetchVendors() {
        if (IS_MOCK) return;
        const { data, error } = await supabase.from('vendors').select('*').order('created_at', { ascending: false });
        if (!error) setVendors(data);
    }

    useEffect(() => { fetchVendors(); }, []);

    function handleSaved(newVendor) {
        if (IS_MOCK && newVendor) {
            setVendors(prev => {
                const idx = prev.findIndex(v => v.id === newVendor.id);
                if (idx >= 0) { const next = [...prev]; next[idx] = newVendor; return next; }
                return [newVendor, ...prev];
            });
        } else {
            fetchVendors();
        }
        setModal(null);
    }

    function handleDelete(id) {
        if (!confirm('Delete this vendor?')) return;
        if (IS_MOCK) {
            setVendors(prev => prev.filter(v => v.id !== id));
            toast.success('Vendor deleted (demo)');
            return;
        }
        supabase.from('vendors').delete().eq('id', id).then(({ error }) => {
            if (error) toast.error(error.message);
            else { toast.success('Vendor deleted'); fetchVendors(); }
        });
    }

    const filtered = vendors.filter(v =>
        v.name.toLowerCase().includes(search.toLowerCase()) ||
        v.contact.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div style={{ padding: 24, minHeight: '100vh', background: '#f5f6fa' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <div>
                    <h2 style={{ fontSize: 28, fontWeight: 800, color: '#111827', margin: 0 }}>Vendors</h2>
                    <p style={{ fontSize: 14, color: '#9ca3af', marginTop: 4 }}>
                        {vendors.length} supplier{vendors.length !== 1 ? 's' : ''} registered
                    </p>
                </div>
                <button onClick={() => setModal('add')} className="btn-primary">
                    <Plus size={18} /> Add Vendor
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
                    placeholder="Search vendors…"
                    onFocus={e => e.target.style.borderColor = '#16a34a'}
                    onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
            </div>

            {/* Table */}
            <div className="dash-card" style={{ overflow: 'hidden' }}>
                <table style={{ width: '100%', fontSize: 14, borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                            {['Vendor Name', 'Contact', 'Address', 'Status', 'Actions'].map(h => (
                                <th key={h} style={{
                                    textAlign: 'left', padding: '14px 20px', fontSize: 11,
                                    fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em',
                                    color: '#9ca3af', background: '#f9fafb',
                                }}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.length === 0 ? (
                            <tr><td colSpan={5} style={{ textAlign: 'center', color: '#9ca3af', padding: 40 }}>No vendors found</td></tr>
                        ) : filtered.map((v, i) => (
                            <tr key={v.id} className="animate-slide-up" style={{
                                animationDelay: `${i * 0.04}s`,
                                borderBottom: '1px solid #f3f4f6',
                                transition: 'background 0.15s',
                            }}
                                onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                <td style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
                                    <div className="team-avatar" style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}>
                                        {v.name[0]}
                                    </div>
                                    <span style={{ fontWeight: 600, color: '#111827' }}>{v.name}</span>
                                </td>
                                <td style={{ padding: '14px 20px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#374151' }}>
                                        <Phone size={13} style={{ color: '#9ca3af' }} />
                                        {v.contact}
                                    </div>
                                </td>
                                <td style={{ padding: '14px 20px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#6b7280', fontSize: 13 }}>
                                        <MapPin size={13} style={{ color: '#9ca3af' }} />
                                        {v.address ?? '—'}
                                    </div>
                                </td>
                                <td style={{ padding: '14px 20px' }}>
                                    <span className="badge badge-green">Active</span>
                                </td>
                                <td style={{ padding: '14px 20px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <button onClick={() => setModal(v)} style={{
                                            background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', transition: 'color 0.2s',
                                        }}
                                            onMouseEnter={e => e.target.style.color = '#16a34a'}
                                            onMouseLeave={e => e.target.style.color = '#9ca3af'}>
                                            <Pencil size={16} />
                                        </button>
                                        <button onClick={() => handleDelete(v.id)} style={{
                                            background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', transition: 'color 0.2s',
                                        }}
                                            onMouseEnter={e => e.target.style.color = '#dc2626'}
                                            onMouseLeave={e => e.target.style.color = '#9ca3af'}>
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {modal && (
                <VendorModal
                    vendor={modal === 'add' ? null : modal}
                    onClose={() => setModal(null)}
                    onSaved={handleSaved}
                />
            )}
        </div>
    );
}
