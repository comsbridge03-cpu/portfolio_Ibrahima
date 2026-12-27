import { describe, expect, it } from "vitest";

import { initialPortfolioContent } from "@/content/portfolio";
import { portfolioContentSchema, projectSchema } from "@/lib/portfolio-schema";

describe("portfolio content schema", () => {
  it("accepts the current source content for the explicit first import", () => {
    expect(portfolioContentSchema.safeParse(initialPortfolioContent).success).toBe(true);
  });

  it("uses the concise six-destination navigation and still accepts legacy sections", () => {
    expect(initialPortfolioContent.sections.map(({ id }) => id)).toEqual([
      "accueil",
      "a-propos",
      "competences",
      "projets",
      "services",
      "contact",
    ]);
    expect(
      portfolioContentSchema.safeParse({
        ...initialPortfolioContent,
        sections: [
          { id: "parcours", label: "Parcours" },
          { id: "certifications", label: "Certifications" },
        ],
      }).success,
    ).toBe(true);
  });

  it("lists the audiovisual tools in the requested order with brand logos", () => {
    const videoTools = initialPortfolioContent.competences.find(
      ({ categorie }) => categorie === "Montage vidéo",
    )?.competences;

    expect(videoTools?.map(({ nom }) => nom)).toEqual([
      "CapCut",
      "Filmora",
      "DaVinci Resolve",
      "Adobe Premiere Pro",
    ]);
    expect(videoTools?.map(({ icone }) => icone)).toEqual([
      "capcut",
      "filmora",
      "davinci-resolve",
      "premiere-pro",
    ]);
  });

  it("includes the COM’S BRIDGE project details and official logo", () => {
    const project = initialPortfolioContent.projets.find(({ slug }) => slug === "coms-bridge");

    expect(project).toMatchObject({
      titre: "COM’S BRIDGE",
      contexte: "Communication digitale et marketing",
      imageUrl: "/projects/coms-bridge-logo.jpg",
      imageAlt: "Logo officiel de COM’S BRIDGE",
      imageFit: "contain",
      outils: [],
      competences: [
        "Community Management",
        "Création de contenu",
        "Communication digitale",
        "Gestion des réseaux sociaux",
      ],
    });
    expect(project?.description).toContain("Chargé de communication digitale");
    expect(project?.description).toContain("Création et configuration des comptes professionnels");
    expect(project?.description).toContain("Élaboration de publications adaptées");
    expect(portfolioContentSchema.safeParse(initialPortfolioContent).success).toBe(true);
  });

  it("rejects malformed project slugs and unsupported skill icons", () => {
    const invalidProject: unknown = {
      ...initialPortfolioContent,
      projets: [{ ...initialPortfolioContent.projets[0], slug: "" }],
    };
    const invalidSkill: unknown = {
      ...initialPortfolioContent,
      competences: [
        {
          categorie: "Test",
          competences: [{ nom: "Outil", icone: "nonexistent-icon" }],
        },
      ],
    };
    const duplicateProject: unknown = {
      ...initialPortfolioContent,
      projets: [initialPortfolioContent.projets[0], initialPortfolioContent.projets[0]],
    };
    const duplicateProjectIds: unknown = {
      ...initialPortfolioContent,
      projets: [
        { ...initialPortfolioContent.projets[0], id: "shared-project-id" },
        { ...initialPortfolioContent.projets[1], id: "shared-project-id" },
      ],
    };

    expect(portfolioContentSchema.safeParse(invalidProject).success).toBe(false);
    expect(portfolioContentSchema.safeParse(invalidSkill).success).toBe(false);
    expect(portfolioContentSchema.safeParse(duplicateProject).success).toBe(false);
    expect(portfolioContentSchema.safeParse(duplicateProjectIds).success).toBe(false);
  });

  it("keeps a project gallery scoped to its project and requires a gallery photo for its cover", () => {
    const project = {
      ...initialPortfolioContent.projets[0],
      id: "project-id",
      gallery: [
        {
          id: "photo-1",
          path: "projects/project-id/photo.jpg",
          name: "photo.jpg",
          kind: "photo",
          mimeType: "image/jpeg",
          size: 1024,
          createdAt: "2026-12-15T00:00:00.000Z",
        },
      ],
      coverMediaId: "photo-1",
    };

    expect(projectSchema.safeParse(project).success).toBe(true);
    expect(
      projectSchema.safeParse({
        ...project,
        gallery: [{ ...project.gallery[0], path: "projects/another-project/photo.jpg" }],
      }).success,
    ).toBe(false);
    expect(
      projectSchema.safeParse({
        ...project,
        gallery: [{ ...project.gallery[0], path: "projects/project-id/../another/photo.jpg" }],
      }).success,
    ).toBe(false);
    expect(projectSchema.safeParse({ ...project, coverMediaId: "video-1" }).success).toBe(false);
  });
});
