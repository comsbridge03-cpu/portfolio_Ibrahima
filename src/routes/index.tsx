import type { ReactNode } from "react";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Code2,
  Download,
  ExternalLink,
  ImageIcon,
  Mail,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { services } from "@/content/portfolio";
import { whatsappHref } from "@/lib/portfolio-utils";
import { NetworkHero } from "@/components/site/NetworkHero";
import { Section } from "@/components/site/Section";
import { Reveal } from "@/components/site/Reveal";
import { RichText } from "@/components/site/RichText";
import { ContactForm } from "@/components/site/ContactForm";
import { CreationGalleries } from "@/components/site/CreationGalleries";
import { ProjectCoverImage } from "@/components/site/ProjectGallery";
import { skillIcons } from "@/components/site/icons";
import { usePortfolioContent, usePublishedProfileStatus } from "@/lib/portfolio-content-context";
import { CertificationsHighlights } from "@/components/site/PortfolioHighlights";

export const Route = createFileRoute("/")({
  component: Index,
});

const card =
  "rounded-2xl border border-border bg-card p-6 shadow-card transition-shadow hover:shadow-card-hover";

function Index() {
  const { competences, experiences, liensSociaux, profil, projets } = usePortfolioContent();
  const { status: publishedStatus } = usePublishedProfileStatus();
  const [showAllProjects, setShowAllProjects] = useState(false);
  const featuredProjects = showAllProjects ? projets : projets.slice(0, 3);
  const featuredCompetences = competences.slice(0, 3);
  const additionalCompetences = competences.slice(3);
  const highlights = experiences.slice(0, 2);

  return (
    <>
      <section
        aria-labelledby="accueil-titre"
        className="scroll-mt-20 pb-14 pt-28 md:pb-20 md:pt-32 lg:pb-24"
        id="accueil"
      >
        <div className="mx-auto grid max-w-[1152px] items-center gap-8 px-4 md:px-8 lg:grid-cols-12 lg:gap-12 lg:px-12">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium text-muted-foreground">
              <MapPin aria-hidden className="h-4 w-4 text-highlight" /> {profil.localisation}
            </p>
            <p className="mt-8 text-sm font-semibold uppercase tracking-[0.2em] text-secondary">
              Portfolio · {profil.titre}
            </p>
            <h1
              className="mt-3 text-balance text-4xl font-bold tracking-tight md:text-5xl lg:text-[56px]"
              id="accueil-titre"
            >
              {profil.nom}
            </h1>
            {publishedStatus && (
              <div className="mt-3">
                <p className="inline-flex items-center gap-2 rounded-full border border-highlight/30 bg-highlight/10 px-3 py-1.5 text-sm font-semibold text-highlight">
                  <span aria-hidden className="h-2 w-2 rounded-full bg-highlight" />
                  {publishedStatus.label}
                </p>
                {publishedStatus.message && (
                  <p className="mt-2 text-sm text-muted-foreground">{publishedStatus.message}</p>
                )}
              </div>
            )}
            <p className="mt-5 max-w-[56ch] text-base leading-relaxed text-muted-foreground md:text-lg">
              {profil.accroche}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#projets"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Découvrir mes réalisations <ArrowRight aria-hidden className="h-4 w-4" />
              </a>
              <a
                href="#contact"
                className="inline-flex min-h-11 items-center rounded-lg border border-input px-5 font-semibold hover:bg-muted"
              >
                Me contacter
              </a>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[380px] lg:col-span-5 lg:max-w-[420px]">
            <NetworkHero />
          </div>
        </div>
      </section>

      <Section
        id="a-propos"
        eyebrow="01"
        title="À propos"
        intro="Un parcours entre culture, communication et création numérique."
        muted
      >
        <div className="grid gap-8 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <div className={`${card} h-full`}>
              <p className="text-lg leading-relaxed">{profil.parcours}</p>
              {profil.aPropos.length > 1 && (
                <details className="group mt-5 border-t border-border pt-4">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold text-primary marker:hidden">
                    Lire mon parcours complet
                    <ArrowRight
                      aria-hidden
                      className="h-4 w-4 rotate-90 transition-transform group-open:-rotate-90"
                    />
                  </summary>
                  <div className="mt-4 space-y-4 text-muted-foreground">
                    {profil.aPropos.map((paragraph) => (
                      <AboutParagraph key={paragraph} text={paragraph} />
                    ))}
                  </div>
                </details>
              )}
            </div>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            {highlights.map((experience) => (
              <Reveal className={`${card} p-5`} key={experience.intitule}>
                <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                  {experience.type} · {experience.periode}
                </p>
                <h3 className="mt-2 text-lg font-semibold">{experience.intitule}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {experience.organisation} · {experience.lieu}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
        {experiences.length > 0 && (
          <details className="group mt-6 rounded-2xl border border-border bg-background px-5">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 font-semibold marker:hidden">
              Parcours détaillé
              <ArrowRight
                aria-hidden
                className="h-4 w-4 rotate-90 transition-transform group-open:-rotate-90"
              />
            </summary>
            <ol className="space-y-5 border-t border-border py-5">
              {experiences.map((experience) => (
                <li
                  className="grid gap-1 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-5"
                  key={experience.intitule}
                >
                  <p className="text-sm text-muted-foreground">
                    {experience.periode} · {experience.type}
                  </p>
                  <div>
                    <h3 className="font-semibold">{experience.intitule}</h3>
                    <p className="text-sm text-muted-foreground">
                      {experience.organisation} · {experience.lieu}
                    </p>
                    {experience.description && (
                      <RichText
                        className="mt-2 space-y-2 text-sm text-muted-foreground"
                        text={experience.description}
                      />
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </details>
        )}
        <CertificationsHighlights />
      </Section>

      <Section
        id="competences"
        eyebrow="02"
        title="Compétences"
        intro="Trois expertises complémentaires, soutenues par des outils adaptés à chaque projet."
      >
        <div className="grid gap-5 md:grid-cols-3">
          {featuredCompetences.map((category) => (
            <Reveal className={`${card} h-full`} key={category.categorie}>
              <h3 className="text-lg font-semibold">{category.categorie}</h3>
              <ul className="mt-5 flex flex-wrap gap-2">
                {category.competences.map((skill) => {
                  const Icon = skillIcons[skill.icone];
                  return (
                    <li
                      className="inline-flex min-h-9 items-center gap-2 rounded-full bg-muted px-3 text-sm"
                      key={skill.nom}
                    >
                      {typeof Icon === "string" ? (
                        <img src={Icon} alt="" className="h-4 w-4" aria-hidden />
                      ) : (
                        <Icon aria-hidden className="h-4 w-4 text-primary" />
                      )}
                      {skill.nom}
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          ))}
        </div>
        {additionalCompetences.length > 0 && (
          <details className="group mt-6 rounded-2xl border border-border bg-card px-5">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 font-semibold marker:hidden">
              Voir les autres domaines et outils
              <ArrowRight
                aria-hidden
                className="h-4 w-4 rotate-90 transition-transform group-open:-rotate-90"
              />
            </summary>
            <div className="grid gap-5 border-t border-border py-5 md:grid-cols-3">
              {additionalCompetences.map((category) => (
                <div key={category.categorie}>
                  <h3 className="font-semibold">{category.categorie}</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {category.competences.map((skill) => (
                      <li className="rounded-full bg-muted px-3 py-1.5 text-sm" key={skill.nom}>
                        {skill.nom}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </details>
        )}
      </Section>

      <Section
        id="projets"
        eyebrow="03"
        title="Réalisations"
        intro="Une sélection de projets concrets en design, communication et audiovisuel."
        royal
      >
        {projets.length === 0 ? (
          <p className="text-white/80">Les projets seront bientôt présentés ici.</p>
        ) : (
          <ul className="grid auto-rows-fr gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featuredProjects.map((p) => (
              <li key={p.slug}>
                <Reveal className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/20 bg-white/[0.06] shadow-card transition-shadow hover:shadow-card-hover">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-project-detail-active p-4">
                    {p.coverMediaId ? (
                      <ProjectCoverImage
                        project={p}
                        className={`h-full w-full ${p.imageFit === "contain" ? "bg-white object-contain" : "object-cover"}`}
                      />
                    ) : p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.imageAlt ?? p.titre}
                        width={p.imageWidth}
                        height={p.imageHeight}
                        loading="lazy"
                        className={`h-full w-full ${p.imageFit === "contain" ? "bg-white object-contain" : "object-cover"}`}
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-white/70">
                        <ImageIcon className="h-10 w-10" aria-hidden />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-white/70">
                      {p.contexte}
                    </p>
                    <h3 className="mt-2 text-xl font-semibold text-white">{p.titre}</h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/80">
                      {p.resume}
                    </p>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {p.outils.map((o) => (
                        <li
                          key={o}
                          className="rounded-lg bg-white/10 px-2 py-1 text-xs font-medium text-white/90"
                        >
                          {o}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto flex flex-wrap gap-2 pt-6">
                      <Link
                        to="/projets/$slug"
                        params={{ slug: p.slug }}
                        className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white transition-colors duration-200 active:border-white active:bg-white active:text-project-detail-active"
                      >
                        Voir le projet <span className="sr-only">: {p.titre}</span>{" "}
                        <ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                      {p.demoUrl && (
                        <a
                          href={p.demoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-white/25 px-4 text-sm font-semibold text-white hover:bg-white/10"
                        >
                          <ExternalLink className="h-4 w-4" aria-hidden /> Voir la démo
                        </a>
                      )}
                      {p.codeUrl && (
                        <a
                          href={p.codeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-white/25 px-4 text-sm font-semibold text-white hover:bg-white/10"
                        >
                          <Code2 className="h-4 w-4" aria-hidden /> Voir le code source
                        </a>
                      )}
                    </div>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        )}
        {projets.length > 3 && (
          <div className="mt-8 text-center">
            <button
              aria-expanded={showAllProjects}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/30 px-5 font-semibold text-white transition-colors hover:bg-white/10"
              onClick={() => setShowAllProjects((show) => !show)}
              type="button"
            >
              {showAllProjects ? "Réduire la sélection" : "Voir toutes les réalisations"}
              <ArrowRight
                aria-hidden
                className={`h-4 w-4 transition-transform ${showAllProjects ? "-rotate-90" : "rotate-90"}`}
              />
            </button>
          </div>
        )}
        <CreationGalleries />
      </Section>

      <Section
        id="services"
        eyebrow="04"
        title="Services"
        intro="Des solutions créatives et concrètes pour faire avancer votre communication."
      >
        <ul className="grid gap-5 md:grid-cols-3">
          {services.map(({ title, description, icon: Icon }) => (
            <li key={title}>
              <Reveal className={`${card} h-full`}>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-highlight/10 text-highlight">
                  <Icon aria-hidden className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-xl font-semibold">{title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{description}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="contact"
        eyebrow="05"
        title="Contact"
        intro="Un projet, une opportunité ou une question ? Échangeons."
        muted
      >
        <div className="grid gap-8 lg:grid-cols-12">
          <Reveal className="space-y-4 lg:col-span-5">
            <ContactItem
              icon={<Mail className="h-5 w-5" aria-hidden />}
              label="E-mail"
              href={`mailto:${profil.email}`}
              value={profil.email}
            />
            <ContactItem
              icon={<MessageCircle className="h-5 w-5" aria-hidden />}
              label="WhatsApp"
              href={whatsappHref(profil.whatsapp)}
              value={profil.whatsapp}
              external
            />
            <ContactItem
              icon={<MapPin className="h-5 w-5" aria-hidden />}
              label="Localisation"
              value={profil.localisation}
            />
            {liensSociaux.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {liensSociaux.map((l) => (
                  <li key={l.url}>
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm hover:bg-muted"
                    >
                      {l.nom}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {profil.cvUrl && (
              <a
                href={profil.cvUrl}
                download
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-highlight px-5 font-semibold text-on-accent hover:bg-highlight-hover"
              >
                <Download className="h-4 w-4" aria-hidden /> Télécharger mon CV
              </a>
            )}
          </Reveal>
          <Reveal className="lg:col-span-7">
            <ContactForm />
          </Reveal>
        </div>
      </Section>
    </>
  );
}

function AboutParagraph({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <p className="max-w-none">
      {parts.map((part, index) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={index} className="font-semibold text-foreground">
            {part.slice(2, -2)}
          </strong>
        ) : (
          part
        ),
      )}
    </p>
  );
}

function ContactItem({
  icon,
  label,
  value,
  href,
  external,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  href?: string;
  external?: boolean;
}) {
  const body = (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-sm text-muted-foreground">{label}</span>
        <span className="block break-all font-medium">{value}</span>
      </span>
    </>
  );
  return href ? (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      className="flex items-center gap-4 rounded-2xl border border-border bg-background p-4 hover:shadow-card-hover"
    >
      {body}
    </a>
  ) : (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-background p-4">
      {body}
    </div>
  );
}
