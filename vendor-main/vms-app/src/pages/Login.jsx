import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Receipt } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Login() {
    const { signIn } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: '', password: '' });
    const [show, setShow] = useState(false);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setLoading(true);
        try {
            await signIn(form.email, form.password);
            navigate('/dashboard');
        } catch (err) {
            toast.error(err.message || 'Login failed');
        } finally {
            setLoading(false);
        }
    }

    const inputStyle = {
        width: '100%',
        background: '#f9fafb',
        border: '1px solid #e5e7eb',
        borderRadius: 12,
        padding: '12px 16px',
        color: '#111827',
        fontSize: 14,
        outline: 'none',
        fontFamily: 'Inter, sans-serif',
        transition: 'border-color 0.2s',
    };

    return (
        <div style={{
            minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'linear-gradient(135deg, #f0fdf4 0%, #f5f6fa 50%, #dcfce7 100%)',
            padding: 16,
        }}>
            <div style={{ width: '100%', maxWidth: 420 }}>
                {/* Logo */}
                <div style={{ textAlign: 'center', marginBottom: 32 }}>
                    <div style={{
                        width: 64, height: 64, borderRadius: 18,
                        background: 'linear-gradient(135deg, #16a34a, #15803d)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 16px',
                        boxShadow: '0 8px 24px rgba(22, 163, 74, 0.3)',
                    }}>
                        <Receipt size={28} style={{ color: '#fff' }} />
                    </div>
                    <h1 style={{ fontSize: 24, fontWeight: 800, color: '#111827', margin: 0 }}>Vendor Management</h1>
                    <p style={{ fontSize: 14, color: '#9ca3af', marginTop: 4 }}>Sign in to your account</p>
                </div>

                {/* Card */}
                <div className="dash-card" style={{ padding: 32 }}>
                    <form onSubmit={handleSubmit}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                            <div>
                                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Email</label>
                                <input
                                    type="email" required value={form.email}
                                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                                    style={inputStyle}
                                    placeholder="admin@example.com"
                                    onFocus={e => e.target.style.borderColor = '#16a34a'}
                                    onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Password</label>
                                <div style={{ position: 'relative' }}>
                                    <input
                                        type={show ? 'text' : 'password'} required value={form.password}
                                        onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                                        style={{ ...inputStyle, paddingRight: 44 }}
                                        placeholder="••••••••"
                                        onFocus={e => e.target.style.borderColor = '#16a34a'}
                                        onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                                    />
                                    <button type="button" onClick={() => setShow(s => !s)}
                                        style={{
                                            position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                                            background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer',
                                            transition: 'color 0.2s',
                                        }}>
                                        {show ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>

                            <button type="submit" disabled={loading}
                                style={{
                                    width: '100%', padding: '14px 20px', borderRadius: 12, border: 'none',
                                    background: loading ? '#d1d5db' : 'linear-gradient(135deg, #16a34a, #15803d)',
                                    color: '#fff', fontWeight: 700, fontSize: 14,
                                    cursor: loading ? 'not-allowed' : 'pointer', transition: 'all 0.2s',
                                    boxShadow: loading ? 'none' : '0 4px 12px rgba(22,163,74,0.3)',
                                    fontFamily: 'Inter, sans-serif',
                                }}>
                                {loading ? 'Signing in…' : 'Sign In'}
                            </button>
                        </div>
                    </form>

                    <p style={{ textAlign: 'center', color: '#6b7280', fontSize: 14, marginTop: 24 }}>
                        Don't have an account?{' '}
                        <Link to="/signup" style={{ color: '#16a34a', fontWeight: 600, textDecoration: 'none', transition: 'color 0.2s' }}>
                            Sign up
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
