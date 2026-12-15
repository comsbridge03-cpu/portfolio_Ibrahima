import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";

import { SupabaseConfigurationError, getSupabaseConfig } from "./supabase-config";
import { portfolioContentSchema, type PortfolioContent } from "./portfolio-schema";
import {
  getPublicProfileStatusError,
  publishedProfileStatusSchema,
  type PublishedProfileStatus,
} from "./profile-status-schema";

export type PortfolioContentResult =
  | {
      ok: true;
      content: PortfolioContent;
      profileStatus: PublishedProfileStatus | null;
      profileStatusError: string | null;
    }
  | { ok: false; error: string };

export const getPublicPortfolioContent = createServerFn({ method: "GET" }).handler(
  async (): Promise<PortfolioContentResult> => {
    let config: ReturnType<typeof getSupabaseConfig>;
    try {
      config = getSupabaseConfig();
    } catch (error) {
      if (error instanceof SupabaseConfigurationError) {
        return { ok: false, error: error.message };
      }
      throw error;
    }

    const supabase = createClient(config.url, config.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase
      .from("portfolio_content")
      .select("content")
      .eq("id", "main")
      .maybeSingle();

    if (error) {
      console.error("Public portfolio content query failed.", { code: error.code });
      if (error.code === "PGRST205") {
        return {
          ok: false,
          error:
            "La table portfolio_content est absente. Appliquez supabase/schema.sql dans Supabase.",
        };
      }
      return {
        ok: false,
        error: `Impossible de lire le contenu dans Supabase (code ${error.code || "inconnu"}). Vérifiez la configuration et les politiques RLS.`,
      };
    }

    if (!data) {
      return {
        ok: false,
        error: "Aucun contenu de portfolio n’est encore enregistré dans Supabase.",
      };
    }

    const parsed = portfolioContentSchema.safeParse(data.content);
    if (!parsed.success) {
      console.error("Public portfolio content failed validation.", {
        issues: parsed.error.issues.map(({ path, message }) => ({
          path: path.join("."),
          message,
        })),
      });
      return {
        ok: false,
        error: "Le contenu Supabase ne respecte pas le format attendu par l’application.",
      };
    }

    const { data: statusData, error: statusQueryError } = await supabase
      .from("profile_status")
      .select("label,status,message")
      .eq("is_published", true)
      .maybeSingle();

    let profileStatus: PublishedProfileStatus | null = null;
    let profileStatusError: string | null = null;

    if (statusQueryError) {
      console.error("Public profile status query failed.", { code: statusQueryError.code });
      profileStatusError = getPublicProfileStatusError(statusQueryError.code);
    } else if (statusData) {
      const parsedStatus = publishedProfileStatusSchema.safeParse(statusData);
      if (parsedStatus.success) {
        profileStatus = parsedStatus.data;
      } else {
        console.error("Public profile status failed validation.", {
          issues: parsedStatus.error.issues.map(({ path, message }) => ({
            path: path.join("."),
            message,
          })),
        });
        profileStatusError = "Le statut professionnel enregistré a un format invalide.";
      }
    }

    return {
      ok: true,
      content: parsed.data,
      profileStatus,
      profileStatusError,
    };
  },
);
