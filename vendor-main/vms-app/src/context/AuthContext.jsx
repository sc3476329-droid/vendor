import { createContext, useContext, useEffect, useState } from 'react';
import { supabase, IS_MOCK } from '../lib/supabaseClient';
import { MOCK_USER, MOCK_PROFILE } from '../lib/mockData';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    // ── MOCK MODE ─────────────────────────────────────────────
    if (IS_MOCK) {
        // Auto-login as demo owner — just check localStorage
        useEffect(() => {
            const stored = localStorage.getItem('vms_mock_user');
            if (stored) {
                setUser(MOCK_USER);
                setProfile(JSON.parse(stored));
            }
            setLoading(false);
        }, []);

        async function signIn(email, password) {
            // Accept any credentials in mock mode
            setUser(MOCK_USER);
            const role = email.includes('owner') ? 'owner' : 'staff';
            const mockProfile = { ...MOCK_PROFILE, role, email, name: email.split('@')[0] };
            setProfile(mockProfile);
            localStorage.setItem('vms_mock_user', JSON.stringify(mockProfile));
        }

        async function signUp(email, password, name, role = 'staff') {
            const mockProfile = { ...MOCK_PROFILE, role, email, name };
            setUser(MOCK_USER);
            setProfile(mockProfile);
            localStorage.setItem('vms_mock_user', JSON.stringify(mockProfile));
        }

        async function signOut() {
            localStorage.removeItem('vms_mock_user');
            setUser(null);
            setProfile(null);
        }

        return (
            <AuthContext.Provider value={{ user, profile, loading, signIn, signUp, signOut }}>
                {children}
            </AuthContext.Provider>
        );
    }

    // ── REAL SUPABASE MODE ────────────────────────────────────
    async function fetchProfile(userId) {
        const { data } = await supabase
            .from('users')
            .select('*')
            .eq('id', userId)
            .single();
        setProfile(data);
    }

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null);
            if (session?.user) fetchProfile(session.user.id);
            setLoading(false);
        });

        const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
            if (session?.user) fetchProfile(session.user.id);
            else setProfile(null);
        });

        return () => listener.subscription.unsubscribe();
    }, []);

    async function signIn(email, password) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
    }

    async function signUp(email, password, name, role = 'staff') {
        const { error } = await supabase.auth.signUp({
            email, password,
            options: { data: { name, role } },
        });
        if (error) throw error;
    }

    async function signOut() {
        await supabase.auth.signOut();
    }

    return (
        <AuthContext.Provider value={{ user, profile, loading, signIn, signUp, signOut }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
