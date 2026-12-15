import { createFileRoute } from "@tanstack/react-router";

import { AdminShell } from "@/components/admin/admin-shell";
import { PortfolioContentDashboard } from "@/components/admin/portfolio-content-dashboard";
import { requireAdminRoute } from "@/lib/admin-route";

export const Route = createFileRoute("/admin/content")({
  beforeLoad: requireAdminRoute,
  head: () => ({
    meta: [
      { title: "Gestion du contenu | Administration" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: PortfolioContentPage,
});

function PortfolioContentPage() {
  const { adminEmail } = Route.useRouteContext();

  return (
    <AdminShell active="content" adminEmail={adminEmail} title="Gestion du contenu">
      <PortfolioContentDashboard />
    </AdminShell>
  );
}
