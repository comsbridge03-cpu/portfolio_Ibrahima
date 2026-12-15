import { createServerFn } from "@tanstack/react-start";

import { SupabaseConfigurationError } from "./supabase-config";

export const getAdminSession = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { getAdminSessionForRequest } = await import("./supabase-auth.server");
    return await getAdminSessionForRequest();
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) {
      return null;
    }
    throw error;
  }
});

export const getAdminDashboardStats = createServerFn({ method: "GET" }).handler(async () => {
  const { getAdminDashboardStatsForRequest } = await import("./supabase-auth.server");
  return getAdminDashboardStatsForRequest();
});
