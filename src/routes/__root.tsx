import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
  useLocation,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { themeInitScript } from "@/components/site/ThemeToggle";
import { readMaintenanceMode } from "@/lib/publicData";
import { Settings2 } from "lucide-react";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="font-heading text-7xl font-bold text-primary">404</p>
        <h1 className="mt-4 text-2xl font-semibold text-foreground">Page introuvable</h1>
        <p className="mt-2 text-muted-foreground">
          La page que vous cherchez n'existe pas ou a Ã©tÃ© dÃ©placÃ©e.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Retour Ã  l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Ibrahima Ndiaye â€“ RÃ©fÃ©rent Digital | Portfolio" },
      { name: "description", content: "Portfolio d'Ibrahima Ndiaye, RÃ©fÃ©rent Digital Ã  Dakar : design graphique, community management et production audiovisuelle." },
      { name: "author", content: "Ibrahima Ndiaye" },
      { property: "og:title", content: "Ibrahima Ndiaye â€“ RÃ©fÃ©rent Digital | Portfolio" },
      { property: "og:description", content: "Portfolio d'Ibrahima Ndiaye, RÃ©fÃ©rent Digital Ã  Dakar : design graphique, community management et production audiovisuelle." },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "fr_FR" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");
  const [maintenance, setMaintenance] = useState<"checking" | "on" | "off">("checking");

  useEffect(() => {
    if (isAdmin) {
      setMaintenance("off");
      return;
    }
    let active = true;
    setMaintenance("checking");
    void readMaintenanceMode()
      .then((enabled) => {
        if (active) setMaintenance(enabled ? "on" : "off");
      })
      .catch((error: unknown) => {
        console.error("Impossible de charger le mode maintenance.", error);
        if (active) setMaintenance("off");
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  return (
    <QueryClientProvider client={queryClient}>
      {maintenance === "on" && !isAdmin ? <MaintenancePage /> : maintenance === "checking" && !isAdmin ? (
        <div className="min-h-screen bg-background" aria-busy="true" aria-label="Chargement du portfolio" />
      ) : (
        <>
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <a href="#contenu" className="sr-only z-[60] rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
            Aller au contenu
          </a>
          {!isAdmin && <Header />}
          <main id="contenu" tabIndex={-1} className="outline-hidden">
            <Outlet />
          </main>
          {!isAdmin && <Footer />}
        </>
      )}
    </QueryClientProvider>
  );
}

function MaintenancePage() {
  return <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16 text-center"><div className="max-w-lg rounded-3xl border border-border bg-card p-8 shadow-card md:p-12"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-highlight/10 text-highlight"><Settings2 className="h-7 w-7" aria-hidden /></span><p className="mt-6 text-sm font-semibold uppercase tracking-[.18em] text-highlight">Retour bientÃ´t</p><h1 className="mt-3 font-heading text-3xl font-bold">Portfolio en maintenance</h1><p className="mt-3 text-muted-foreground">Le site fait peau neuve. Merci de revenir un peu plus tard.</p></div></main>;
}

