import { createFileRoute } from "@tanstack/react-router";

import { AdminShell } from "@/components/admin/admin-shell";
import { CreationsManager } from "@/components/admin/creations-manager";
import { requireAdminRoute } from "@/lib/admin-route";

export const Route = createFileRoute("/admin/creations")({
  beforeLoad: requireAdminRoute,
  head: () => ({
    meta: [
      { title: "Mes créations | Administration" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: CreationsPage,
});

function CreationsPage() {
  const { adminEmail } = Route.useRouteContext();

  return (
    <AdminShell active="creations" adminEmail={adminEmail} title="Mes créations">
      <CreationsManager />
    </AdminShell>
  );
}
