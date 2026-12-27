import { ArrowUp } from "lucide-react";
import { usePortfolioContent } from "@/lib/portfolio-content-context";

export function Footer() {
  const { liensSociaux, profil } = usePortfolioContent();
  return (
    <footer className="border-t border-footer-accent/70 bg-footer-background text-white">
      <div className="mx-auto flex max-w-[1152px] flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-8 lg:px-12">
        <div className="min-w-0">
          <p className="font-heading text-lg font-bold">{profil.nom}</p>
          <a
            href={`mailto:${profil.email}`}
            className="break-all text-white underline-offset-4 hover:underline"
          >
            {profil.email}
          </a>
          <p className="mt-2 text-sm text-white">
            © {new Date().getFullYear()} {profil.nom}. Tous droits réservés.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {liensSociaux.map((l) => (
            <a
              key={l.url}
              href={l.url}
              target="_blank"
              rel="noreferrer"
              className="min-h-11 inline-flex items-center text-sm text-white underline-offset-4 hover:underline"
            >
              {l.nom}
            </a>
          ))}
          <a
            href="#contenu"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-footer-accent px-4 text-sm font-medium text-white transition-colors hover:border-highlight hover:bg-highlight hover:text-on-accent"
          >
            <ArrowUp className="h-4 w-4" aria-hidden /> Retour en haut
          </a>
        </div>
      </div>
    </footer>
  );
}
