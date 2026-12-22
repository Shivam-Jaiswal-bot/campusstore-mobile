import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// A9 — one shared Supabase client for the whole app.
// EXPO_PUBLIC_* variables are inlined into the JS bundle at build time, so only
// the PUBLIC project URL and PUBLISHABLE key may ever go here (never a
// secret/service-role key or the database password).
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

/** Readable reason shown by screens when the client cannot be created. */
export const supabaseConfigError: string | null =
  !url || !key
    ? 'Supabase is not configured. Copy .env.example to .env, set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY, then restart Expo.'
    : null;

// Nullable instead of throwing at import time: a missing .env shows an error
// state on screen rather than crashing the whole app.
export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: {
          // No browser redirect URL to read a session from on native.
          detectSessionInUrl: false,
        },
      })
    : null;
