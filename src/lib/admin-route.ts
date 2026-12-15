import { redirect } from "@tanstack/react-router";

import { getAdminSession } from "./admin-auth.server";

export async function requireAdminRoute() {
  const admin = await getAdminSession();
  if (!admin) {
    throw redirect({ to: "/admin/login" });
  }
  return { adminEmail: admin.email };
}
