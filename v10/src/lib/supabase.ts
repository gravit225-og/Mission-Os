import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const cloudConfigured = Boolean(url && anonKey);
let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!cloudConfigured || !url || !anonKey) {
    throw new Error('Cloud is not configured. Add the Supabase URL and publishable anon key to your V10 environment variables.');
  }
  if (!client) client = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return client;
}
