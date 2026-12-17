import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it.each([
    "/admin",
    "/admin/login",
    "/admin/reset-password",
    "/admin/content",
    "/admin/creations",
    "/admin/resources",
    "/admin/categories",
    "/admin/certifications",
    "/admin/profile-status",
    "/admin/maintenance",
  ])("matches the admin route %s", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes(path);

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("keeps login and password recovery outside the protected dashboard route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    for (const path of ["/admin/login", "/admin/reset-password"]) {
      const routeIds = router.matchRoutes(path).map((match) => match.routeId);
      expect(routeIds).not.toContain("/admin/");
    }
  });

  it("keeps content management pages out of the protected dashboard index route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    for (const path of [
      "/admin/content",
      "/admin/creations",
      "/admin/resources",
      "/admin/categories",
      "/admin/certifications",
      "/admin/profile-status",
      "/admin/maintenance",
    ]) {
      const routes = router.matchRoutes(path);
      expect(routes.at(-1)?.routeId).not.toBe(rootRouteId);
      expect(routes.some((match) => match.routeId === "/admin/")).toBe(false);
    }
  });
});
