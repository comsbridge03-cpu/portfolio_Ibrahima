import { describe, expect, it } from "vitest";

import {
  getAdminDashboardCount,
  getProfileStatusErrorMessage,
  parseMaintenanceSetting,
  slugify,
} from "@/lib/admin-content";

describe("admin content helpers", () => {
  it("creates URL-safe slugs from French titles", () => {
    expect(slugify("Ressources pédagogiques & vidéos")).toBe("ressources-pedagogiques-videos");
  });

  it("reads only valid maintenance values from the public JSON setting", () => {
    expect(parseMaintenanceSetting({ enabled: true, message: "Retour bientôt" })).toEqual({
      enabled: true,
      message: "Retour bientôt",
    });
    expect(parseMaintenanceSetting({ enabled: "yes", message: null })).toEqual({
      enabled: false,
      message: "",
    });
    expect(parseMaintenanceSetting(null)).toEqual({ enabled: false, message: "" });
  });

  it("keeps the dashboard available when Supabase does not return a count", () => {
    expect(getAdminDashboardCount("ressources", { count: null, error: null })).toBeNull();
    expect(getAdminDashboardCount("ressources", { count: 0, error: null })).toBe(0);
  });

  it("still reports Supabase errors when loading dashboard counts", () => {
    expect(() =>
      getAdminDashboardCount("ressources", {
        count: null,
        error: { message: "relation not found" },
      }),
    ).toThrow("Impossible de charger le nombre de ressources.");
  });

  it("explains how to fix a missing profile status table", () => {
    expect(
      getProfileStatusErrorMessage({
        code: "PGRST205",
        message: "Could not find the table 'public.profile_status' in the schema cache",
      }),
    ).toContain("Exécutez supabase/schema.sql");
  });
});
