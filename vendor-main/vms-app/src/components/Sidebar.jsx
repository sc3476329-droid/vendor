import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard, Users, Package, Receipt, History,
    LogOut, ShoppingCart, Settings, HelpCircle, BarChart3, QrCode
} from 'lucide-react';

const ownerLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/vendors', icon: Users, label: 'Vendors' },
    { to: '/products', icon: Package, label: 'Products' },
    { to: '/billing', icon: QrCode, label: 'Scan & Sell' },
    { to: '/bills', icon: History, label: 'Bill History' },
];

const staffLinks = [
    { to: '/billing', icon: QrCode, label: 'Scan & Sell' },
    { to: '/bills', icon: History, label: 'Bill History' },
];

const generalLinks = [
    { icon: Settings, label: 'Settings', to: '#' },
    { icon: HelpCircle, label: 'Help', to: '#' },
];

export default function Sidebar() {
    const { profile, signOut } = useAuth();
    const navigate = useNavigate();
    const links = profile?.role === 'owner' ? ownerLinks : staffLinks;

    async function handleSignOut() {
        await signOut();
        navigate('/login');
    }

    return (
        <aside className="sidebar-wrapper" style={{
            width: 240,
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            background: '#ffffff',
            borderRight: '1px solid #e5e7eb',
            height: '100vh',
            position: 'sticky',
            top: 0,
            overflow: 'hidden',
        }}>
            {/* Logo */}
            <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid #f3f4f6' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        background: 'linear-gradient(135deg, #16a34a, #15803d)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}>
                        <Receipt size={18} style={{ color: '#fff' }} />
                    </div>
                    <div>
                        <h1 style={{ fontWeight: 700, fontSize: 16, color: '#111827', lineHeight: 1, margin: 0 }}>VMS</h1>
                        <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>Vendor Manager</p>
                    </div>
                </div>
            </div>

            {/* Menu Section */}
            <nav style={{ flex: 1, padding: '16px 12px', overflowY: 'auto' }}>
                <p style={{
                    fontSize: 10,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: '#9ca3af',
                    padding: '0 12px',
                    marginBottom: 8,
                }}>Menu</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {links.map(({ to, icon: Icon, label }) => (
                        <NavLink
                            key={to}
                            to={to}
                            style={({ isActive }) => ({
                                display: 'flex',
                                alignItems: 'center',
                                gap: 12,
                                padding: '10px 12px',
                                borderRadius: 10,
                                fontSize: 14,
                                fontWeight: isActive ? 600 : 500,
                                textDecoration: 'none',
                                transition: 'all 0.2s ease',
                                background: isActive ? '#f0fdf4' : 'transparent',
                                color: isActive ? '#15803d' : '#4b5563',
                                borderLeft: isActive ? '3px solid #16a34a' : '3px solid transparent',
                            })}
                        >
                            <Icon size={18} />
                            {label}
                        </NavLink>
                    ))}
                </div>

                {/* General Section */}
                <p style={{
                    fontSize: 10,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: '#9ca3af',
                    padding: '0 12px',
                    marginTop: 24,
                    marginBottom: 8,
                }}>General</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {generalLinks.map(({ icon: Icon, label, to }) => (
                        <a
                            key={label}
                            href={to}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 12,
                                padding: '10px 12px',
                                borderRadius: 10,
                                fontSize: 14,
                                fontWeight: 500,
                                textDecoration: 'none',
                                color: '#4b5563',
                                borderLeft: '3px solid transparent',
                                transition: 'all 0.2s ease',
                            }}
                        >
                            <Icon size={18} />
                            {label}
                        </a>
                    ))}
                </div>
            </nav>

            {/* User & Logout */}
            <div style={{ padding: '12px', borderTop: '1px solid #f3f4f6' }}>
                <div style={{ padding: '8px 12px', marginBottom: 4 }}>
                    <p style={{ fontSize: 14, fontWeight: 600, color: '#111827', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {profile?.name}
                    </p>
                    <p style={{ fontSize: 12, color: '#16a34a', margin: 0, textTransform: 'capitalize', fontWeight: 500 }}>
                        {profile?.role}
                    </p>
                </div>
                <button
                    onClick={handleSignOut}
                    style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '10px 12px',
                        borderRadius: 10,
                        fontSize: 14,
                        fontWeight: 500,
                        border: 'none',
                        background: 'transparent',
                        color: '#4b5563',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={e => { e.target.style.background = '#fef2f2'; e.target.style.color = '#dc2626'; }}
                    onMouseLeave={e => { e.target.style.background = 'transparent'; e.target.style.color = '#4b5563'; }}
                >
                    <LogOut size={18} /> Sign Out
                </button>
            </div>
        </aside>
    );
}
