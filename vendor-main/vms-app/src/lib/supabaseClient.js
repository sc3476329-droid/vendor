import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if real Supabase credentials are provided
export const IS_MOCK =
    !supabaseUrl ||
    !supabaseAnonKey ||
    supabaseUrl === 'your_supabase_project_url' ||
    supabaseAnonKey === 'your_supabase_anon_key';

// Only create real client when credentials exist
export const supabase = IS_MOCK
    ? null
    : createClient(supabaseUrl, supabaseAnonKey);
