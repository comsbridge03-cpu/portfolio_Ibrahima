import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  useRouterState,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { themeInitScript } from "@/components/site/ThemeToggle";
import { getPublicPortfolioContent } from "@/lib/portfolio-content.server";
import { PortfolioContentProvider } from "@/lib/portfolio-content-provider";
import { readMaintenanceMode } from "@/lib/publicData";
import { Settings2 } from "lucide-react";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="font-heading text-7xl font-bold text-primary">404</p>
        <h1 className="mt-4 text-2xl font-semibold text-foreground">Page introuvable</h1>
        <p className="mt-2 text-muted-foreground">
          La page que vous recherchez n’existe pas ou a été déplacée.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Retour à l’accueil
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
          Cette page n’a pas pu être chargée
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Une erreur est survenue. Actualisez la page ou retournez à l’accueil.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Réessayer
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Retour à l’accueil
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: ({ location }) =>
    location.pathname.startsWith("/admin") ? null : getPublicPortfolioContent(),
  shouldReload: true,
  head: ({ loaderData }) => {
    const seo = loaderData?.ok
      ? loaderData.content.seo
      : {
          titre: "Ibrahima Ndiaye – Portfolio",
          description: "Portfolio d’Ibrahima Ndiaye.",
        };
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title: seo.titre },
        { name: "description", content: seo.description },
        { name: "author", content: "Ibrahima Ndiaye" },
        { property: "og:title", content: seo.titre },
        { property: "og:description", content: seo.description },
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
    };
  },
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
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const portfolioResult = Route.useLoaderData();
  const router = useRouter();
  const [maintenance, setMaintenance] = useState<"checking" | "on" | "off">("checking");

  useEffect(() => {
    if (isAdminRoute) {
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
  }, [isAdminRoute]);

  return (
    <QueryClientProvider client={queryClient}>
      {isAdminRoute ? (
        <Outlet />
      ) : maintenance === "on" ? (
        <MaintenancePage />
      ) : maintenance === "checking" ? (
        <div
          className="min-h-screen bg-background"
          aria-busy="true"
          aria-label="Chargement du portfolio"
        />
      ) : portfolioResult?.ok ? (
        <PortfolioContentProvider
          content={portfolioResult.content}
          profileStatus={portfolioResult.profileStatus}
          profileStatusError={portfolioResult.profileStatusError}
        >
          <a
            href="#contenu"
            className="sr-only z-[60] rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
          >
            Aller au contenu
          </a>
          <Header />
          <main id="contenu" tabIndex={-1} className="outline-hidden">
            <Outlet />
          </main>
          <Footer />
        </PortfolioContentProvider>
      ) : (
        <main
          id="contenu"
          className="flex min-h-screen items-center justify-center bg-background px-4 py-16"
        >
          <section aria-labelledby="portfolio-load-error" className="max-w-xl text-center">
            <h1 id="portfolio-load-error" className="text-2xl font-semibold">
              Le portfolio n’a pas pu être chargé
            </h1>
            <p className="mt-3 text-muted-foreground">
              {portfolioResult?.error ?? "Aucune réponse de Supabase n’a été reçue."}
            </p>
            <button
              className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground"
              onClick={() => void router.invalidate()}
              type="button"
            >
              Réessayer
            </button>
          </section>
        </main>
      )}
    </QueryClientProvider>
  );
}

function MaintenancePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16 text-center">
      <div className="max-w-lg rounded-3xl border border-border bg-card p-8 shadow-card md:p-12">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-highlight/10 text-highlight">
          <Settings2 className="h-7 w-7" aria-hidden />
        </span>
        <p className="mt-6 text-sm font-semibold uppercase tracking-[.18em] text-highlight">
          Retour bientôt
        </p>
        <h1 className="mt-3 font-heading text-3xl font-bold">Portfolio en maintenance</h1>
        <p className="mt-3 text-muted-foreground">
          Le site fait peau neuve. Merci de revenir un peu plus tard.
        </p>
      </div>
    </main>
  );
}
