export class SupabaseConfigurationError extends Error {
  constructor() {
    super(
      "Supabase n'est pas configuré. Ajoutez VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY ou VITE_SUPABASE_ANON_KEY à l'environnement du projet.",
    );
    this.name = "SupabaseConfigurationError";
  }
}

export function getSupabaseConfig() {
  const url = import.meta.env["VITE_SUPABASE_URL"]?.trim();
  const anonKey =
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"]?.trim() ||
    import.meta.env["VITE_SUPABASE_ANON_KEY"]?.trim();

  if (!url || !anonKey) {
    throw new SupabaseConfigurationError();
  }

  return { url, anonKey };
}
