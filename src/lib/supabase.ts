import { createClient } from '@supabase/supabase-js';
import { config } from '../config/env';

if (process.env.NODE_ENV !== 'test') {
    if (!config.supabase.url || !config.supabase.serviceRoleKey) {
        throw new Error('Missing Supabase configuration');
    }
}

// Provide fallback values for tests to prevent createClient from throwing
const supabaseUrl = config.supabase.url || 'https://placeholder.supabase.co';
const supabaseKey = config.supabase.serviceRoleKey || 'placeholder';

export const supabase = createClient(
    supabaseUrl,
    supabaseKey,
    {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
        },
    }
);
