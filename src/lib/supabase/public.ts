import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./config";

/**
 * Cliente Supabase de solo lectura para datos públicos del catálogo (`anon`).
 * No usa cookies ni sesión, lo que permite caché/revalidación y prefetch rápido
 * en rutas públicas sin afectar la autenticación real de `/admin`.
 */
export function createPublicClient() {
  const { url, anonKey } = getSupabaseEnv();
  return createSupabaseClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
