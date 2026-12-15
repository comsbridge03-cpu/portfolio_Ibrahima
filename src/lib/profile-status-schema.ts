import { z } from "zod";

export const publishedProfileStatusSchema = z.object({
  label: z.string().trim().min(1).max(100),
  status: z.enum(["employed", "internship", "available", "freelance"]),
  message: z.string().max(1000).nullable(),
});

export type PublishedProfileStatus = z.infer<typeof publishedProfileStatusSchema>;

export function getPublicProfileStatusError(code: string | undefined) {
  if (code === "PGRST205") {
    return "Le statut professionnel ne peut pas être chargé. Appliquez supabase/schema.sql dans Supabase.";
  }

  return `Impossible de charger le statut professionnel depuis Supabase (code ${code || "inconnu"}).`;
}
