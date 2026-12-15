import { z } from "zod";

export const portfolioIconNames = [
  "pen-tool",
  "image",
  "figma",
  "film",
  "clapperboard",
  "scissors",
  "video",
  "layout-dashboard",
  "megaphone",
  "palette",
  "calendar-clock",
  "bar-chart-3",
  "target",
  "kanban",
  "message-square",
  "list-checks",
  "check-square",
  "file-text",
  "cloud",
  "notebook-pen",
  "capcut",
  "filmora",
  "davinci-resolve",
  "premiere-pro",
] as const;

export const projectSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  titre: z.string().min(1),
  contexte: z.string(),
  resume: z.string(),
  description: z.string(),
  outils: z.array(z.string()),
  competences: z.array(z.string()).optional(),
  imageUrl: z.string().optional(),
  imageAlt: z.string().optional(),
  imageFit: z.literal("contain").optional(),
  imageWidth: z.number().int().positive().optional(),
  imageHeight: z.number().int().positive().optional(),
  demoUrl: z.string().url().optional(),
  codeUrl: z.string().url().optional(),
  imageDetailLayout: z.enum(["poster"]).optional(),
});

export const profileSchema = z.object({
  nom: z.string(),
  initiales: z.string(),
  titre: z.string(),
  localisation: z.string(),
  accroche: z.string(),
  email: z.string().email(),
  whatsapp: z.string(),
  photoUrl: z.string().optional(),
  photoAlt: z.string().optional(),
  cvUrl: z.string().optional(),
  aPropos: z.array(z.string()),
  parcours: z.string(),
  interets: z.array(z.string()),
});

export const seoSchema = z.object({
  titre: z.string(),
  description: z.string(),
});

export const socialLinkSchema = z.object({
  nom: z.string(),
  url: z.string().url(),
});

export const skillSchema = z.object({
  nom: z.string(),
  icone: z.enum(portfolioIconNames),
  niveau: z.enum(["Débutant", "Intermédiaire", "Avancé"]).optional(),
});

export const skillCategorySchema = z.object({
  categorie: z.string(),
  competences: z.array(skillSchema),
});

export const experienceSchema = z.object({
  type: z.enum(["Formation", "Expérience"]),
  intitule: z.string(),
  organisation: z.string(),
  lieu: z.string(),
  periode: z.string(),
  description: z.string().optional(),
});

export const sectionSchema = z.object({
  id: z.enum(["a-propos", "competences", "projets", "parcours", "certifications", "contact"]),
  label: z.string(),
});

export const portfolioContentSchema = z
  .object({
    profil: profileSchema,
    seo: seoSchema,
    liensSociaux: z.array(socialLinkSchema),
    competences: z.array(skillCategorySchema),
    projets: z.array(projectSchema),
    experiences: z.array(experienceSchema),
    sections: z.array(sectionSchema),
  })
  .superRefine((content, context) => {
    const projectSlugs = new Set<string>();
    content.projets.forEach((project, index) => {
      if (projectSlugs.has(project.slug)) {
        context.addIssue({
          code: "custom",
          path: ["projets", index, "slug"],
          message: "Chaque projet doit avoir un slug unique.",
        });
      }
      projectSlugs.add(project.slug);
    });
  });

export type PortfolioContent = z.infer<typeof portfolioContentSchema>;
