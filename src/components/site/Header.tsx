import { Link } from "@tanstack/react-router";
import { Download, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { usePortfolioContent } from "@/lib/portfolio-content-context";
import { ThemeToggle } from "./ThemeToggle";

const navButtonClass =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-nav-highlight bg-nav-highlight px-4 text-sm font-medium text-white shadow-sm transition-all duration-200 ease-out hover:scale-[1.03] hover:border-nav-highlight-hover hover:bg-nav-highlight-hover hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100";

const primaryNavigation = [
  { id: "accueil", label: "Accueil" },
  { id: "a-propos", label: "À propos" },
  { id: "competences", label: "Compétences" },
  { id: "projets", label: "Réalisations" },
  { id: "services", label: "Services" },
  { id: "contact", label: "Contact" },
] as const;

export function Header() {
  const { profil, sections } = usePortfolioContent();
  const [open, setOpen] = useState(false);
  const navItems = primaryNavigation.map((item) => {
    const configuredSection = sections.find((section) => section.id === item.id);
    return {
      ...item,
      label:
        item.id === "projets" && configuredSection?.label === "Projets"
          ? item.label
          : (configuredSection?.label ?? item.label),
    };
  });
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const cv = profil.cvUrl && (
    <a
      href={profil.cvUrl}
      download
      className="inline-flex h-11 items-center gap-2 rounded-lg bg-highlight px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-highlight-hover"
    >
      <Download className="h-4 w-4" aria-hidden /> Télécharger mon CV
    </a>
  );

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-16 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1152px] items-center justify-between gap-4 px-4 md:px-8 lg:px-12">
        <Link to="/" className="flex min-h-11 items-center gap-2 font-heading text-lg font-bold">
          <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full bg-highlight" />
          {profil.nom}
        </Link>
        <nav aria-label="Navigation principale" className="hidden lg:block">
          <ul className="flex items-center gap-2">
            {navItems.map((item) => (
              <li key={item.id}>
                <Link to="/" hash={item.id} className={navButtonClass}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <div className="hidden lg:block">{cv}</div>
          <ThemeToggle />
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? (
              <X className="h-5 w-5" aria-hidden />
            ) : (
              <Menu className="h-5 w-5" aria-hidden />
            )}
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="menu-mobile"
          aria-label="Navigation mobile"
          className="border-b border-border bg-background lg:hidden"
        >
          <ul className="mx-auto flex max-w-[1152px] flex-col gap-2 px-4 py-4 md:px-8">
            {navItems.map((item) => (
              <li key={item.id}>
                <Link
                  to="/"
                  hash={item.id}
                  onClick={() => setOpen(false)}
                  className={`${navButtonClass} w-full`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            {cv && <li className="pt-2">{cv}</li>}
          </ul>
        </nav>
      )}
    </header>
  );
}
