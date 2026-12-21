export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseEnv();
  return (
    url.length > 0 &&
    anonKey.length > 0 &&
    (url.startsWith("https://") || url.startsWith("http://")) &&
    !url.includes("tu-proyecto.supabase.co") &&
    !anonKey.includes("tu_anon_key_aqui")
  );
}
