import { useEffect, useState } from 'react';
import { supabase, IS_MOCK } from '../lib/supabaseClient';
import { MOCK_DASHBOARD, MOCK_VENDORS, MOCK_PRODUCTS } from '../lib/mockData';
import { useRealtime } from '../hooks/useRealtime';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/formatCurrency';
import {
    BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, Tooltip, ResponsiveContainer
} from 'recharts';
import {
    TrendingUp, ShoppingBag, Package, Users, Zap, ArrowUpRight,
    Search, Bell, Mail, Plus, Download, Clock, AlertTriangle,
    CheckCircle2, Loader2, Timer
} from 'lucide-react';

const CHART_COLORS = ['#16a34a', '#22c55e', '#4ade80', '#86efac', '#bbf7d0'];
const AVATAR_COLORS = ['#16a34a', '#7c3aed', '#2563eb', '#ea580c', '#dc2626'];
const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// ─── Stat Card ────────────────────────────────────────────────
function StatCard({ label, value, sub, active, delay }) {
    return (
        <div className={`stat-card animate-slide-up stagger-${delay} ${active ? 'active' : ''}`}>
            <div className="stat-arrow">
                <ArrowUpRight size={16} />
            </div>
            <p className="stat-label">{label}</p>
            <p className="stat-value">{value}</p>
            {sub && <p className="stat-sub">
                <TrendingUp size={12} style={{ color: active ? 'rgba(255,255,255,0.75)' : '#22c55e' }} />
                {sub}
            </p>}
        </div>
    );
}

// ─── Weekly Analytics Bars ────────────────────────────────────
function WeeklyAnalytics({ data }) {
    const maxVal = Math.max(...data.map(d => d.value), 1);
    return (
        <div className="dash-card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#111827', marginBottom: 4 }}>
                Vendor Analytics
            </h3>
            <p style={{ fontSize: 11, color: '#9ca3af', marginBottom: 16 }}>Weekly order volume</p>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 140, justifyContent: 'center' }}>
                {data.map((d, i) => {
                    const h = Math.max((d.value / maxVal) * 120, 8);
                    const isMax = d.value === maxVal;
                    return (
                        <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontSize: 10, fontWeight: 600, color: '#6b7280' }}>
                                {Math.round((d.value / maxVal) * 100)}%
                            </span>
                            <div style={{
                                width: 28,
                                height: h,
                                borderRadius: '8px 8px 8px 8px',
                                background: isMax
                                    ? 'linear-gradient(180deg, #16a34a, #15803d)'
                                    : 'linear-gradient(180deg, #dcfce7, #bbf7d0)',
                                transition: 'height 0.5s ease',
                            }} />
                            <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280' }}>{DAYS[i]}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ─── Reminders / Alerts ──────────────────────────────────────
function Reminders({ lowStock }) {
    return (
        <div className="dash-card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#111827', marginBottom: 12 }}>
                Reminders
            </h3>
            {lowStock.length > 0 ? (
                <>
                    <div style={{ marginBottom: 12 }}>
                        <p style={{ fontSize: 16, fontWeight: 700, color: '#111827' }}>
                            Restock {lowStock[0]?.name}
                        </p>
                        <p style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>
                            Only <strong style={{ color: '#dc2626' }}>{lowStock[0]?.quantity}</strong> left in stock
                        </p>
                    </div>
                    <button className="btn-primary" style={{ borderRadius: 10 }}>
                        <AlertTriangle size={14} /> View Low Stock
                    </button>
                </>
            ) : (
                <div style={{ textAlign: 'center', padding: '16px 0' }}>
                    <CheckCircle2 size={24} style={{ color: '#22c55e', margin: '0 auto 8px' }} />
                    <p style={{ fontSize: 13, color: '#6b7280' }}>All stock levels are healthy!</p>
                </div>
            )}
        </div>
    );
}

// ─── Product List ─────────────────────────────────────────────
function ProductList({ products }) {
    const statusColors = { high: 'badge-green', medium: 'badge-yellow', low: 'badge-red' };
    return (
        <div className="dash-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>Products</h3>
                <button className="btn-outline" style={{ padding: '6px 14px', fontSize: 12 }}>
                    <Plus size={14} /> New
                </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {products.slice(0, 5).map((p, i) => {
                    const stockLevel = p.quantity <= p.low_stock_threshold ? 'low'
                        : p.quantity <= p.low_stock_threshold * 3 ? 'medium' : 'high';
                    const statusLabel = stockLevel === 'high' ? 'In Stock' : stockLevel === 'medium' ? 'Low Stock' : 'Critical';
                    return (
                        <div key={p.id} className="animate-slide-up" style={{
                            animationDelay: `${i * 0.05}s`,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '8px 0',
                            borderBottom: i < 4 ? '1px solid #f3f4f6' : 'none',
                        }}>
                            <div className="team-avatar" style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length], width: 32, height: 32, fontSize: 12 }}>
                                {p.name[0]}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ fontSize: 13, fontWeight: 600, color: '#111827', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {p.name}
                                </p>
                                <p style={{ fontSize: 11, color: '#9ca3af', margin: 0 }}>
                                    {p.category} · Qty: {p.quantity}
                                </p>
                            </div>
                            <span className={`badge ${statusColors[stockLevel]}`}>{statusLabel}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ─── Team / Vendors ───────────────────────────────────────────
function VendorCollaboration({ vendors }) {
    return (
        <div className="dash-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>
                    Vendor Collaboration
                </h3>
                <button className="btn-outline" style={{ padding: '6px 14px', fontSize: 12 }}>
                    <Plus size={14} /> Add Vendor
                </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {vendors.slice(0, 4).map((v, i) => (
                    <div key={v.id} className="animate-slide-up" style={{
                        animationDelay: `${i * 0.06}s`,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 0',
                        borderBottom: i < 3 ? '1px solid #f3f4f6' : 'none',
                    }}>
                        <div className="team-avatar" style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}>
                            {v.name[0]}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ fontSize: 13, fontWeight: 600, color: '#111827', margin: 0 }}>{v.name}</p>
                            <p style={{ fontSize: 11, color: '#9ca3af', margin: 0 }}>
                                Supplier · <strong style={{ color: '#374151' }}>{v.address}</strong>
                            </p>
                        </div>
                        <span className="badge badge-green">Active</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ─── Revenue Progress Donut ──────────────────────────────────
function RevenueProgress({ percentage }) {
    const radius = 70;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;

    return (
        <div className="dash-card" style={{ padding: 20, textAlign: 'center' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#111827', marginBottom: 16, textAlign: 'left' }}>
                Revenue Target
            </h3>
            <div style={{ position: 'relative', width: 160, height: 160, margin: '0 auto 16px' }}>
                <svg width="160" height="160" className="progress-ring">
                    <circle cx="80" cy="80" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="12" />
                    <circle
                        cx="80" cy="80" r={radius}
                        fill="none"
                        stroke="url(#progressGrad)"
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        style={{ transition: 'stroke-dashoffset 1s ease' }}
                    />
                    <defs>
                        <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#16a34a" />
                            <stop offset="100%" stopColor="#22c55e" />
                        </linearGradient>
                    </defs>
                </svg>
                <div style={{
                    position: 'absolute', top: '50%', left: '50%',
                    transform: 'translate(-50%, -50%) rotate(0deg)',
                    textAlign: 'center',
                }}>
                    <p style={{ fontSize: 28, fontWeight: 800, color: '#111827', margin: 0 }}>{percentage}%</p>
                    <p style={{ fontSize: 11, color: '#9ca3af', margin: 0 }}>Target Met</p>
                </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 16, fontSize: 11 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#16a34a' }}></span>
                    Completed
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b' }}></span>
                    In Progress
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#e5e7eb' }}></span>
                    Pending
                </span>
            </div>
        </div>
    );
}

// ─── Time Tracker ─────────────────────────────────────────────
function TimeTracker() {
    const [seconds, setSeconds] = useState(0);
    const [running, setRunning] = useState(false);

    useEffect(() => {
        if (!running) return;
        const id = setInterval(() => setSeconds(s => s + 1), 1000);
        return () => clearInterval(id);
    }, [running]);

    const hrs = String(Math.floor(seconds / 3600)).padStart(2, '0');
    const mins = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
    const secs = String(seconds % 60).padStart(2, '0');

    return (
        <div className="dash-card" style={{
            padding: 24,
            background: 'linear-gradient(135deg, #14532d 0%, #166534 50%, #15803d 100%)',
            color: '#fff',
            position: 'relative',
            overflow: 'hidden',
        }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, color: 'rgba(255,255,255,0.85)' }}>
                Time Tracker
            </h3>
            <p style={{
                fontSize: 36,
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '0.02em',
                margin: '12px 0 20px',
                textAlign: 'center',
            }}>
                {hrs}:{mins}:{secs}
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                <button
                    onClick={() => setRunning(!running)}
                    style={{
                        width: 44, height: 44, borderRadius: '50%',
                        background: running ? '#f59e0b' : '#22c55e',
                        border: 'none', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.2s ease',
                    }}
                >
                    {running ? <Timer size={18} color="#fff" /> : <Timer size={18} color="#fff" />}
                </button>
                <button
                    onClick={() => { setRunning(false); setSeconds(0); }}
                    style={{
                        width: 44, height: 44, borderRadius: '50%',
                        background: '#dc2626',
                        border: 'none', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.2s ease',
                    }}
                >
                    <div style={{ width: 14, height: 14, borderRadius: 3, background: '#fff' }} />
                </button>
            </div>
            {/* Decorative wave */}
            <div style={{
                position: 'absolute', bottom: 0, left: 0, right: 0, height: 40,
                background: 'linear-gradient(180deg, transparent, rgba(0,0,0,0.15))',
                borderRadius: '0 0 16px 16px',
                pointerEvents: 'none',
            }} />
        </div>
    );
}

// ═════════════════════════════════════════════════════════════
// ─── MAIN DASHBOARD ─────────────────────────────────────────
// ═════════════════════════════════════════════════════════════
export default function Dashboard() {
    const { profile } = useAuth();
    const [todaySales, setTodaySales] = useState(MOCK_DASHBOARD.todaySales);
    const [monthlySales, setMonthlySales] = useState(MOCK_DASHBOARD.monthlySales);
    const [categorySales, setCategorySales] = useState(MOCK_DASHBOARD.categorySales);
    const [topProducts, setTopProducts] = useState(MOCK_DASHBOARD.topProducts);
    const [lowStock, setLowStock] = useState(MOCK_DASHBOARD.lowStock);
    const [totalProducts, setTotalProducts] = useState(6);
    const [totalVendors, setTotalVendors] = useState(3);
    const [vendors, setVendors] = useState(MOCK_VENDORS);
    const [products, setProducts] = useState(MOCK_PRODUCTS);

    // Weekly analytics mock
    const weeklyData = [
        { value: 40 }, { value: 55 }, { value: 80 }, { value: 65 },
        { value: 45 }, { value: 70 }, { value: 30 },
    ];

    async function fetchAll() {
        if (IS_MOCK) return;
        const [today, monthly, cat, top, low, prods, vends] = await Promise.all([
            supabase.from('v_today_sales').select('*').single(),
            supabase.from('v_monthly_sales').select('*'),
            supabase.from('v_category_sales').select('*'),
            supabase.from('v_top_products').select('*'),
            supabase.from('v_low_stock').select('*'),
            supabase.from('products').select('id', { count: 'exact', head: true }),
            supabase.from('vendors').select('id', { count: 'exact', head: true }),
        ]);
        setTodaySales(today.data ?? { bill_count: 0, revenue: 0 });
        setMonthlySales((monthly.data ?? []).reverse().map(r => ({
            month: new Date(r.month).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
            revenue: Number(r.revenue),
            bills: Number(r.bill_count),
        })));
        setCategorySales((cat.data ?? []).map(r => ({ name: r.category, value: Number(r.revenue) })));
        setTopProducts(top.data ?? []);
        setLowStock(low.data ?? []);
        setTotalProducts(prods.count ?? 0);
        setTotalVendors(vends.count ?? 0);
    }

    useEffect(() => { fetchAll(); }, []);
    if (!IS_MOCK) {
        useRealtime('bills', fetchAll);
        useRealtime('products', fetchAll);
    }

    const revenueTarget = Math.min(Math.round((todaySales.revenue / 5000) * 100), 100);

    return (
        <div style={{ minHeight: '100vh', background: '#f5f6fa' }}>
            {/* ─── Top Bar ──────────────────────────────── */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 28px',
                background: '#fff',
                borderBottom: '1px solid #e5e7eb',
                position: 'sticky',
                top: 0,
                zIndex: 20,
            }}>
                {/* Search */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    background: '#f9fafb',
                    border: '1px solid #e5e7eb',
                    borderRadius: 10,
                    padding: '8px 16px',
                    width: 280,
                }}>
                    <Search size={16} style={{ color: '#9ca3af' }} />
                    <input
                        type="text"
                        placeholder="Search vendors, products..."
                        style={{
                            border: 'none',
                            background: 'transparent',
                            outline: 'none',
                            fontSize: 13,
                            color: '#374151',
                            width: '100%',
                            fontFamily: 'Inter',
                        }}
                    />
                    <span style={{
                        fontSize: 10,
                        color: '#9ca3af',
                        background: '#e5e7eb',
                        padding: '2px 6px',
                        borderRadius: 4,
                        fontWeight: 600,
                    }}>⌘ F</span>
                </div>

                {/* Right side */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <button style={{
                        width: 36, height: 36, borderRadius: 10, border: '1px solid #e5e7eb',
                        background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', transition: 'all 0.2s', color: '#6b7280',
                    }}>
                        <Mail size={16} />
                    </button>
                    <button style={{
                        width: 36, height: 36, borderRadius: 10, border: '1px solid #e5e7eb',
                        background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', position: 'relative', transition: 'all 0.2s', color: '#6b7280',
                    }}>
                        <Bell size={16} />
                        <span style={{
                            width: 8, height: 8, borderRadius: '50%', background: '#dc2626',
                            position: 'absolute', top: 6, right: 6,
                        }} />
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 8 }}>
                        <div className="team-avatar" style={{ background: '#16a34a', width: 36, height: 36, fontSize: 14 }}>
                            {profile?.name?.[0] || 'U'}
                        </div>
                        <div>
                            <p style={{ fontSize: 13, fontWeight: 600, color: '#111827', margin: 0 }}>
                                {profile?.name || 'User'}
                            </p>
                            <p style={{ fontSize: 11, color: '#9ca3af', margin: 0 }}>
                                {profile?.email || 'user@vms.demo'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* ─── Dashboard Content ───────────────────── */}
            <div style={{ padding: '24px 28px' }}>
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                    <div>
                        <h2 style={{ fontSize: 28, fontWeight: 800, color: '#111827', margin: 0 }}>Dashboard</h2>
                        <p style={{ fontSize: 14, color: '#9ca3af', marginTop: 4 }}>
                            Plan, prioritize, and manage your vendors with ease.
                        </p>
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                        {IS_MOCK && (
                            <div style={{
                                display: 'flex', alignItems: 'center', gap: 6,
                                padding: '8px 14px', borderRadius: 10,
                                background: '#fef9c3', border: '1px solid #fde68a',
                            }}>
                                <Zap size={13} style={{ color: '#a16207' }} />
                                <span style={{ fontSize: 12, fontWeight: 600, color: '#a16207' }}>Demo Mode</span>
                            </div>
                        )}
                        <button className="btn-primary">
                            <Plus size={16} /> Add Vendor
                        </button>
                        <button className="btn-outline">
                            <Download size={16} /> Export Data
                        </button>
                    </div>
                </div>

                {/* ─── KPI Cards ────────────────────────── */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
                    <StatCard
                        label="Total Revenue" value={formatCurrency(todaySales.revenue)}
                        sub="Increased from last month" active={true} delay={1}
                    />
                    <StatCard
                        label="Total Products" value={totalProducts}
                        sub="Increased from last month" delay={2}
                    />
                    <StatCard
                        label="Active Vendors" value={totalVendors}
                        sub="Increased from last month" delay={3}
                    />
                    <StatCard
                        label="Pending Orders" value={todaySales.bill_count}
                        sub="On track" delay={4}
                    />
                </div>

                {/* ─── Middle Row ──────────────────────────── */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 24 }}>
                    <WeeklyAnalytics data={weeklyData} />
                    <Reminders lowStock={lowStock} />
                    <ProductList products={products} />
                </div>

                {/* ─── Bottom Row ──────────────────────────── */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
                    <VendorCollaboration vendors={vendors} />
                    <RevenueProgress percentage={revenueTarget || 41} />
                    <TimeTracker />
                </div>
            </div>
        </div>
    );
}
