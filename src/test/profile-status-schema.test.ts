import { describe, expect, it } from "vitest";

import { publishedProfileStatusSchema } from "@/lib/profile-status-schema";

describe("published profile status schema", () => {
  it("accepts a published status with an optional public message", () => {
    expect(
      publishedProfileStatusSchema.safeParse({
        label: "Disponible",
        status: "available",
        message: "Ouvert aux opportunités professionnelles.",
      }).success,
    ).toBe(true);

    expect(
      publishedProfileStatusSchema.safeParse({
        label: "En poste",
        status: "employed",
        message: null,
      }).success,
    ).toBe(true);
  });

  it("rejects unknown status values and empty badge labels", () => {
    expect(
      publishedProfileStatusSchema.safeParse({
        label: "Disponible",
        status: "unknown",
        message: null,
      }).success,
    ).toBe(false);
    expect(
      publishedProfileStatusSchema.safeParse({
        label: " ",
        status: "available",
        message: null,
      }).success,
    ).toBe(false);
  });
});
