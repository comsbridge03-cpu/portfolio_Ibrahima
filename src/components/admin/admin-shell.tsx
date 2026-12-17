import { createElement, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Award,
  BookOpen,
  CircleUserRound,
  FileText,
  Gauge,
  LayoutDashboard,
  LogOut,
  Images,
  Settings,
  Tags,
} from "lucide-react";

import { getBrowserSupabaseClient } from "@/lib/supabase-browser";

const navigation = [
  { to: "/admin", label: "Tableau de bord", icon: LayoutDashboard, id: "dashboard" },
  { to: "/admin/content", label: "Contenu du portfolio", icon: FileText, id: "content" },
  { to: "/admin/creations", label: "Mes créations", icon: Images, id: "creations" },
  { to: "/admin/resources", label: "Ressources", icon: BookOpen, id: "resources" },
  { to: "/admin/categories", label: "Catégories", icon: Tags, id: "categories" },
  { to: "/admin/certifications", label: "Certifications", icon: Award, id: "certifications" },
  {
    to: "/admin/profile-status",
    label: "Statut professionnel",
    icon: CircleUserRound,
    id: "status",
  },
  { to: "/admin/maintenance", label: "Maintenance", icon: Settings, id: "maintenance" },
] as const;

type AdminSection = (typeof navigation)[number]["id"];

interface AdminShellProps {
  active: AdminSection;
  adminEmail: string | null;
  children: ReactNode;
  title: string;
}

export function AdminShell({ active, adminEmail, children, title }: AdminShellProps) {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSignOut() {
    setPending(true);
    setErrorMessage("");
    try {
      const { error } = await getBrowserSupabaseClient().auth.signOut();
      if (error) {
        throw error;
      }
      await navigate({ to: "/admin/login" });
    } catch (error) {
      console.error("Admin sign-out failed.", error);
      setErrorMessage("La déconnexion n’a pas abouti. Réessayez.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <aside className="border-b border-slate-200 bg-white md:min-h-screen md:w-64 md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 px-4 py-4 md:px-5 md:py-6">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1C398F] font-heading font-bold text-white">
            IN
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1C398F]">Espace d’administration</p>
            <p className="truncate text-xs text-slate-500">{adminEmail ?? "Administrateur"}</p>
          </div>
        </div>
        <nav
          aria-label="Navigation d’administration"
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:block md:space-y-1 md:px-3"
        >
          {navigation.map(({ to, label, icon, id }) => (
            <Link
              aria-current={active === id ? "page" : undefined}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors md:flex ${
                active === id
                  ? "bg-blue-50 text-[#1C398F]"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
              key={id}
              to={to}
            >
              {createElement(icon, { className: "h-4 w-4 shrink-0", "aria-hidden": true })}
              {label}
            </Link>
          ))}
        </nav>
        <div className="hidden px-3 pb-5 md:block">
          <button
            className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-60"
            disabled={pending}
            onClick={handleSignOut}
            type="button"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            {pending ? "Déconnexion…" : "Se déconnecter"}
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-[#1C398F]" aria-hidden />
            <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              to="/"
            >
              Voir le portfolio
            </Link>
            <button
              aria-label={pending ? "Déconnexion en cours" : "Se déconnecter"}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#1C398F] px-3 text-sm font-semibold text-white transition hover:bg-[#172f76] disabled:opacity-60 md:hidden"
              disabled={pending}
              onClick={handleSignOut}
              type="button"
            >
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </header>
        {errorMessage && (
          <p
            className="mx-4 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-6"
            role="alert"
          >
            {errorMessage}
          </p>
        )}
        <main className="mx-auto max-w-7xl p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
