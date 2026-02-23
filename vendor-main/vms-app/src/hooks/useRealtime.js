import { useEffect, useRef } from 'react';
import { supabase, IS_MOCK } from '../lib/supabaseClient';

/**
 * Subscribes to Supabase Realtime for a table and calls onUpdate when changes arrive.
 * No-op in mock/demo mode.
 * @param {string} table
 * @param {function} onUpdate
 */
export function useRealtime(table, onUpdate) {
    const cbRef = useRef(onUpdate);
    cbRef.current = onUpdate;

    useEffect(() => {
        if (IS_MOCK || !supabase) return; // Skip in demo mode

        const channel = supabase
            .channel(`realtime-${table}`)
            .on('postgres_changes', { event: '*', schema: 'public', table }, (payload) => {
                cbRef.current(payload);
            })
            .subscribe();

        return () => supabase.removeChannel(channel);
    }, [table]);
}
