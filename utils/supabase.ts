import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

// A9 — one shared Supabase client for the whole app.
// A19 — session persistence + token refresh.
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
          // A19: the SDK owns the session. On native it is saved through the
          // AsyncStorage adapter; on web the SDK keeps its default behaviour
          // (localStorage in the browser, memory during server rendering),
          // because AsyncStorage's web build touches `window` during SSR.
          storage: Platform.OS === 'web' ? undefined : AsyncStorage,
          persistSession: true,
          autoRefreshToken: true,
          // No browser redirect URL to read a session from on native.
          detectSessionInUrl: false,
        },
      })
    : null;
