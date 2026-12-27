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

export const projectMediaSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]+$/),
  path: z.string().min(1),
  name: z.string().min(1),
  kind: z.enum(["photo", "video"]),
  mimeType: z.string().min(1),
  size: z.number().int().positive(),
  createdAt: z.string().min(1),
  alt: z.string().optional(),
});

export const projectSchema = z
  .object({
    id: z
      .string()
      .regex(/^[a-zA-Z0-9_-]+$/)
      .optional(),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    titre: z.string().min(1),
    contexte: z.string(),
    resume: z.string(),
    description: z.string(),
    outils: z.array(z.string()),
    competences: z.array(z.string()).optional(),
    imageUrl: z.string().optional(),
    imageAlt: z.string().optional(),
    gallery: z.array(projectMediaSchema).optional(),
    coverMediaId: z
      .string()
      .regex(/^[a-zA-Z0-9_-]+$/)
      .optional(),
    imageFit: z.literal("contain").optional(),
    imageWidth: z.number().int().positive().optional(),
    imageHeight: z.number().int().positive().optional(),
    demoUrl: z.string().url().optional(),
    codeUrl: z.string().url().optional(),
    imageDetailLayout: z.enum(["poster"]).optional(),
  })
  .superRefine((project, context) => {
    const gallery = project.gallery ?? [];
    const ids = new Set<string>();
    const paths = new Set<string>();

    gallery.forEach((media, index) => {
      if (ids.has(media.id)) {
        context.addIssue({
          code: "custom",
          path: ["gallery", index, "id"],
          message: "Chaque média doit avoir un identifiant unique.",
        });
      }
      ids.add(media.id);

      const projectId = project.id ?? project.slug;
      const pathSegments = media.path.split("/");
      if (
        pathSegments.length !== 3 ||
        pathSegments[0] !== "projects" ||
        pathSegments[1] !== projectId ||
        !pathSegments[2] ||
        pathSegments[2] === "." ||
        pathSegments[2] === ".."
      ) {
        context.addIssue({
          code: "custom",
          path: ["gallery", index, "path"],
          message: "Le média doit appartenir à la galerie de ce projet.",
        });
      }
      if (paths.has(media.path)) {
        context.addIssue({
          code: "custom",
          path: ["gallery", index, "path"],
          message: "Un même fichier ne peut pas être associé deux fois.",
        });
      }
      paths.add(media.path);
    });

    if (
      project.coverMediaId &&
      !gallery.some((media) => media.id === project.coverMediaId && media.kind === "photo")
    ) {
      context.addIssue({
        code: "custom",
        path: ["coverMediaId"],
        message: "L’image de couverture doit être une photo de la galerie du projet.",
      });
    }
  });

export type Project = z.infer<typeof projectSchema>;
export type ProjectMedia = z.infer<typeof projectMediaSchema>;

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
  id: z.enum([
    "accueil",
    "a-propos",
    "competences",
    "projets",
    "services",
    "parcours",
    "certifications",
    "contact",
  ]),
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
    const projectIds = new Set<string>();
    content.projets.forEach((project, index) => {
      if (projectSlugs.has(project.slug)) {
        context.addIssue({
          code: "custom",
          path: ["projets", index, "slug"],
          message: "Chaque projet doit avoir un slug unique.",
        });
      }
      projectSlugs.add(project.slug);

      const projectId = project.id ?? project.slug;
      if (projectIds.has(projectId)) {
        context.addIssue({
          code: "custom",
          path: ["projets", index, "id"],
          message: "Chaque projet doit avoir un identifiant unique.",
        });
      }
      projectIds.add(projectId);
    });
  });

export type PortfolioContent = z.infer<typeof portfolioContentSchema>;
