export interface ResourceCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  position: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface LearningResource {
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
}

export interface Certification {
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
}

export interface ProfileStatus {
  id: string;
  label: string;
  status: string;
  message: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface MaintenanceSetting {
  enabled: boolean;
  message: string;
}

export function getAdminDashboardCount(
  label: string,
  result: { count: number | null; error: { message: string } | null },
) {
  if (result.error) {
    throw new Error(`Impossible de charger le nombre de ${label}.`, { cause: result.error });
  }

  return result.count;
}

export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseMaintenanceSetting(value: unknown): MaintenanceSetting {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return { enabled: false, message: "" };
  }

  const record = value as Record<string, unknown>;
  return {
    enabled: record["enabled"] === true,
    message: typeof record["message"] === "string" ? record["message"] : "",
  };
}

export function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }
  return "Une erreur inattendue s’est produite.";
}

export function getProfileStatusErrorMessage(error: unknown) {
  if (
    error !== null &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "PGRST205" &&
    "message" in error &&
    typeof error.message === "string" &&
    error.message.includes("profile_status")
  ) {
    return "La table profile_status est absente dans Supabase. Exécutez supabase/schema.sql dans l’éditeur SQL, puis rechargez cette page.";
  }

  return getErrorMessage(error);
}
