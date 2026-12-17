import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Code2, ExternalLink } from "lucide-react";
import { RichText } from "@/components/site/RichText";
import { ProjectCoverImage, ProjectGallery } from "@/components/site/ProjectGallery";
import { getPublicPortfolioContent } from "@/lib/portfolio-content.server";
import type { PortfolioContent } from "@/lib/portfolio-schema";
import { usePortfolioContent } from "@/lib/portfolio-content-context";

export const Route = createFileRoute("/projets/$slug")({
  loader: async ({ params }) => {
    const result = await getPublicPortfolioContent();
    if (!result.ok) {
      return { projet: null, error: result.error };
    }
    const projet = result.content.projets.find((p) => p.slug === params.slug);
    if (!projet) throw notFound();
    return { projet, error: null };
  },
  head: ({ loaderData }) => {
    const p = loaderData?.projet ?? null;
    const title = p ? `${p.titre} – Ibrahima Ndiaye` : "Projet – Ibrahima Ndiaye";
    const desc = p?.resume ?? "Projet du portfolio d'Ibrahima Ndiaye.";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(p ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  notFoundComponent: ProjectNotFound,
  errorComponent: ProjectNotFound,
  component: ProjectPage,
});

function ProjectNotFound() {
  return (
    <div className="mx-auto max-w-md px-4 pb-24 pt-32 text-center">
      <h1 className="text-4xl font-bold">Page introuvable</h1>
      <p className="mt-3 text-muted-foreground">
        La page que vous recherchez n’existe pas ou a été déplacée.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground"
      >
        Retour à l’accueil
      </Link>
    </div>
  );
}

function ProjectPage() {
  const { error } = Route.useLoaderData();
  const { slug } = Route.useParams();
  const { projets } = usePortfolioContent();
  const p = projets.find((project) => project.slug === slug);

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 pb-24 pt-32 text-center">
        <h1 className="text-2xl font-semibold">Le projet n’a pas pu être chargé</h1>
        <p className="mt-3 text-muted-foreground">{error}</p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground"
        >
          Retour à l’accueil
        </Link>
      </div>
    );
  }
  if (!p) return <ProjectNotFound />;
  const hasCoverMedia = Boolean(
    p.coverMediaId &&
    p.gallery?.some((media) => media.id === p.coverMediaId && media.kind === "photo"),
  );

  return (
    <article className="mx-auto max-w-[1152px] px-4 pb-16 pt-28 md:px-8 md:pb-24 md:pt-32 lg:px-12">
      <Link
        to="/"
        hash="projets"
        className="inline-flex min-h-11 items-center gap-2 font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> Retour aux projets
      </Link>
      <p className="mt-6 text-sm font-semibold text-secondary">{p.contexte}</p>
      <h1 className="mt-2 text-4xl font-bold md:text-5xl lg:text-[56px]">{p.titre}</h1>
      <p className="mt-4 max-w-[70ch] text-lg text-muted-foreground">{p.resume}</p>
      {p.imageDetailLayout === "poster" && (hasCoverMedia || p.imageUrl) ? (
        <div className="mt-10 grid items-start gap-10 lg:grid-cols-2">
          {hasCoverMedia ? (
            <ProjectCoverImage
              project={p}
              loading="eager"
              className="mx-auto block h-auto max-h-[80vh] w-full max-w-full rounded-2xl border border-border object-contain lg:w-auto"
            />
          ) : (
            <img
              src={p.imageUrl}
              alt={p.imageAlt ?? p.titre}
              width={p.imageWidth}
              height={p.imageHeight}
              fetchPriority="high"
              className="mx-auto block h-auto max-h-[80vh] w-full max-w-full rounded-2xl border border-border object-contain lg:w-auto"
            />
          )}
          <div className="space-y-10">
            <RichText text={p.description} className="space-y-4 text-base md:text-lg" />
            <ProjectDetailsAside project={p} />
          </div>
        </div>
      ) : (
        <>
          {hasCoverMedia ? (
            p.imageFit === "contain" ? (
              <div className="mt-10 aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-[var(--bg-alt)] p-6">
                <ProjectCoverImage
                  project={p}
                  loading="eager"
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <ProjectCoverImage
                project={p}
                loading="eager"
                className="mt-10 aspect-video w-full rounded-2xl border border-border object-cover"
              />
            )
          ) : p.imageUrl ? (
            p.imageFit === "contain" ? (
              <div className="mt-10 aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-[var(--bg-alt)] p-6">
                <img
                  src={p.imageUrl}
                  alt={p.imageAlt ?? p.titre}
                  width={p.imageWidth}
                  height={p.imageHeight}
                  fetchPriority="high"
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <img
                src={p.imageUrl}
                alt={p.imageAlt ?? p.titre}
                fetchPriority="high"
                className="mt-10 aspect-video w-full rounded-2xl border border-border object-cover"
              />
            )
          ) : null}
          <div className="mt-10 grid gap-10 lg:grid-cols-12">
            <RichText
              text={p.description}
              className="space-y-4 text-base md:text-lg lg:col-span-8"
            />
            <ProjectDetailsAside project={p} />
          </div>
        </>
      )}
      <ProjectGallery project={p} />
    </article>
  );
}

function ProjectDetailsAside({ project }: { project: PortfolioContent["projets"][number] }) {
  return (
    <aside className="space-y-6 lg:col-span-4">
      {project.outils.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
          <h2 className="text-xl font-semibold">Outils</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {project.outils.map((o) => (
              <li key={o} className="rounded-lg bg-muted px-2 py-1 text-sm">
                {o}
              </li>
            ))}
          </ul>
        </div>
      )}
      {project.competences && project.competences.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
          <h2 className="text-xl font-semibold">Compétences</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {project.competences.map((competence) => (
              <li key={competence} className="rounded-lg bg-muted px-2 py-1 text-sm">
                {competence}
              </li>
            ))}
          </ul>
        </div>
      )}
      {(project.demoUrl || project.codeUrl) && (
        <div className="flex flex-wrap gap-2">
          {project.demoUrl && (
            <a
              href={project.demoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 font-semibold text-primary-foreground"
            >
              <ExternalLink className="h-4 w-4" aria-hidden /> Voir la démo
            </a>
          )}
          {project.codeUrl && (
            <a
              href={project.codeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-input px-4 font-semibold"
            >
              <Code2 className="h-4 w-4" aria-hidden /> Voir le code source
            </a>
          )}
        </div>
      )}
    </aside>
  );
}
