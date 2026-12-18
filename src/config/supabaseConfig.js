import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import { auth } from "./firebaseConfig";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
      // Supabase must have Firebase configured as a third-party auth provider.
      // Firebase custom claims are validated by the SQL RLS policies.
      accessToken: async () => {
        const firebaseUser = auth.currentUser;
        return firebaseUser ? firebaseUser.getIdToken() : null;
      },
    })
  : null;
