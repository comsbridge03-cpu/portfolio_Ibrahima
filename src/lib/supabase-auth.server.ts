import { createServerClient } from "@supabase/ssr";
import { getCookies, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import type { SupabaseClient } from "@supabase/supabase-js";

import { portfolioContentSchema } from "./portfolio-schema";
import { getSupabaseConfig } from "./supabase-config";

function createRequestSupabaseClient(): SupabaseClient {
  const { url, anonKey } = getSupabaseConfig();

  return createServerClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: true,
    },
    cookieOptions: {
      path: "/",
      sameSite: "lax",
      secure: import.meta.env.PROD,
    },
    cookies: {
      getAll() {
        return Object.entries(getCookies()).map(([name, value]) => ({ name, value }));
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value, options } of cookiesToSet) {
          setCookie(name, value, options);
        }

        for (const [name, value] of Object.entries(headers)) {
          setResponseHeader(name, value);
        }
      },
    },
  });
}

async function resolveAdminSession(supabase: SupabaseClient) {
  setResponseHeader("Cache-Control", "private, no-store, max-age=0, must-revalidate");
  setResponseHeader("Pragma", "no-cache");
  setResponseHeader("Expires", "0");

  const { data, error } = await supabase.auth.getUser();

  if (error?.name === "AuthSessionMissingError") {
    return null;
  }
  if (error) {
    throw new Error("La session Supabase n'a pas pu être vérifiée.", { cause: error });
  }
  if (!data.user) {
    return null;
  }

  const { data: isAdmin, error: roleError } = await supabase.rpc("is_admin");
  if (roleError) {
    throw new Error("Le rôle administrateur n'a pas pu être vérifié.", { cause: roleError });
  }
  if (isAdmin !== true) {
    return null;
  }

  return { email: data.user.email ?? null };
}

export async function getAdminSessionForRequest() {
  return resolveAdminSession(createRequestSupabaseClient());
}

export async function getAdminDashboardStatsForRequest() {
  const supabase = createRequestSupabaseClient();
  const admin = await resolveAdminSession(supabase);

  if (!admin) {
    throw new Error("Authentification administrateur requise.");
  }

  const { data, error } = await supabase
    .from("portfolio_content")
    .select("content")
    .eq("id", "main")
    .maybeSingle();

  if (error) {
    throw new Error("Impossible de charger les statistiques du portfolio.", { cause: error });
  }

  const parsed = data ? portfolioContentSchema.safeParse(data.content) : null;
  if (parsed && !parsed.success) {
    throw new Error("Le contenu du portfolio ne respecte pas le format attendu.", {
      cause: parsed.error,
    });
  }
  const content = parsed?.success ? parsed.data : null;
  return {
    projects: content?.projets.length ?? null,
    skills:
      content?.competences.reduce((count, category) => count + category.competences.length, 0) ??
      null,
    experiences: content?.experiences.length ?? null,
    socialLinks: content?.liensSociaux.length ?? null,
  };
}
