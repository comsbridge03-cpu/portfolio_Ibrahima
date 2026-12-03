type PublicRow = Record<string, unknown>;

const publicSupabaseConfig = () => ({
  url: import.meta.env["VITE_SUPABASE_URL"]?.replace(/\/+$/, ""),
  key:
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || import.meta.env["VITE_SUPABASE_ANON_KEY"],
});

async function readPublicRows<T extends PublicRow>(table: string, filters: Record<string, string>) {
  const { url, key } = publicSupabaseConfig();
  if (!url || !key) return [] as T[];
  const query = new URLSearchParams({ select: "*", ...filters });
  const response = await fetch(`${url}/rest/v1/${table}?${query}`, {
    headers: { apikey: key, Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`Supabase public query failed (${response.status}).`);
  return (await response.json()) as T[];
}

export async function readMaintenanceMode() {
  const rows = await readPublicRows<{ value: { enabled?: boolean } }>("site_settings", {
    key: "eq.maintenance_mode",
    is_public: "eq.true",
    limit: "1",
  });
  return Boolean(rows[0]?.value?.enabled);
}

export function readPublishedProfileStatus() {
  return readPublicRows<{ label: string; message: string | null }>("profile_status", {
    select: "label,message",
    is_published: "eq.true",
    order: "updated_at.desc",
    limit: "1",
  });
}

export function readPublishedCertifications() {
  return readPublicRows<{
    id: string;
    title: string;
    issuer: string;
    issued_on: string | null;
    credential_url: string | null;
  }>("certifications", {
    select: "id,title,issuer,issued_on,credential_url",
    is_published: "eq.true",
    order: "position.asc,issued_on.desc",
  });
}

