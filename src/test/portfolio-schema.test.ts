import { describe, expect, it } from "vitest";

import { initialPortfolioContent } from "@/content/portfolio";
import { portfolioContentSchema } from "@/lib/portfolio-schema";

describe("portfolio content schema", () => {
  it("accepts the current source content for the explicit first import", () => {
    expect(portfolioContentSchema.safeParse(initialPortfolioContent).success).toBe(true);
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

    expect(portfolioContentSchema.safeParse(invalidProject).success).toBe(false);
    expect(portfolioContentSchema.safeParse(invalidSkill).success).toBe(false);
    expect(portfolioContentSchema.safeParse(duplicateProject).success).toBe(false);
  });
});
