import { createFileRoute, redirect } from "@tanstack/react-router";
import { BriefcaseBusiness, GraduationCap, Link2, ShieldCheck, Sparkles } from "lucide-react";

import { AdminShell } from "@/components/admin/admin-shell";
import { getAdminDashboardStats, getAdminSession } from "@/lib/admin-auth.server";

export const Route = createFileRoute("/admin/")({
  beforeLoad: async () => {
    const admin = await getAdminSession();
    if (!admin) {
      throw redirect({ to: "/admin/login" });
    }
    return { adminEmail: admin.email };
  },
  loader: () => getAdminDashboardStats(),
  head: () => ({
    meta: [
      { title: "Administration | Ibrahima Ndiaye" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminDashboardPage,
});

function AdminDashboardPage() {
  const { adminEmail } = Route.useRouteContext();
  const stats = Route.useLoaderData();

  const cards = [
    { label: "Projets publiés", value: stats.projects, icon: BriefcaseBusiness },
    { label: "Compétences", value: stats.skills, icon: Sparkles },
    { label: "Expériences et formations", value: stats.experiences, icon: GraduationCap },
    { label: "Liens sociaux", value: stats.socialLinks, icon: Link2 },
  ];

  return (
    <AdminShell active="dashboard" adminEmail={adminEmail} title="Tableau de bord">
      <section>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-[#1C398F]" aria-hidden />
          <h2 className="text-xl font-bold text-slate-900">Vue d’ensemble</h2>
        </div>
        <p className="mt-2 text-slate-600">
          Les données affichées proviennent de Supabase et sont accessibles avec votre session
          administrateur.
        </p>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ label, value, icon: Icon }) => (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={label}>
              <dt className="flex items-center justify-between gap-3 text-sm font-medium text-slate-600">
                {label}
                <Icon className="h-5 w-5 shrink-0 text-[#1C398F]" aria-hidden />
              </dt>
              <dd className="mt-4 text-3xl font-bold text-slate-900">
                {value === null ? "—" : value}
              </dd>
              {value === null && (
                <p className="mt-2 text-xs text-slate-500">
                  La statistique de cette rubrique n’est pas disponible.
                </p>
              )}
            </div>
          ))}
        </dl>
      </section>
    </AdminShell>
  );
}
