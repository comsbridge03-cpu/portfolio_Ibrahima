import { createClient } from "@supabase/supabase-js";

type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      admin_users: Table<
        { user_id: string; email: string | null; created_at: string },
        { user_id: string; email?: string | null }
      >;
      resource_categories: Table<{
        id: string;
        slug: string;
        name: string;
        description: string | null;
        position: number;
        is_published: boolean;
        created_at: string;
        updated_at: string;
      }>;
      learning_resources: Table<{
        id: string;
        category_id: string | null;
        slug: string;
        title: string;
        summary: string | null;
        resource_type: string;
        external_url: string | null;
        file_path: string | null;
        cover_path: string | null;
        position: number;
        is_published: boolean;
        published_at: string | null;
        created_at: string;
        updated_at: string;
      }>;
      certifications: Table<{
        id: string;
        title: string;
        issuer: string;
        issued_on: string | null;
        expires_on: string | null;
        credential_id: string | null;
        credential_url: string | null;
        file_path: string | null;
        image_path: string | null;
        position: number;
        is_published: boolean;
        created_at: string;
        updated_at: string;
      }>;
      profile_status: Table<{
        id: string;
        label: string;
        status: string;
        message: string | null;
        is_published: boolean;
        created_at: string;
        updated_at: string;
      }>;
      site_settings: Table<{
        key: string;
        value: Json;
        is_public: boolean;
        created_at: string;
        updated_at: string;
      }>;
    };
    Views: Record<string, never>;
    Functions: {
      claim_initial_admin: { Args: Record<never, never>; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

let client: ReturnType<typeof createClient<Database>> | null | undefined;

/** The anon/publishable key is public by design; RLS protects every table and bucket. */
export function getSupabase() {
  if (client !== undefined) return client;
  const url = import.meta.env["VITE_SUPABASE_URL"];
  const key =
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || import.meta.env["VITE_SUPABASE_ANON_KEY"];
  client =
    url && key
      ? createClient<Database>(url, key, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
        })
      : null;
  return client;
}

export function getSupabaseConfigError() {
  const missing = [
    ...(!import.meta.env["VITE_SUPABASE_URL"] ? ["VITE_SUPABASE_URL"] : []),
    ...(!(
      import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || import.meta.env["VITE_SUPABASE_ANON_KEY"]
    )
      ? ["VITE_SUPABASE_PUBLISHABLE_KEY"]
      : []),
  ];
  return missing.length ? `Configuration Supabase manquante : ${missing.join(", ")}.` : null;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Une erreur est survenue. RÃ©essaie.";
}

