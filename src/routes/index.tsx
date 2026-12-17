import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Briefcase,
  Code2,
  Download,
  ExternalLink,
  GraduationCap,
  ImageIcon,
  Mail,
  MapPin,
  MessageCircle,
} from "lucide-react";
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
import { CertificationsSection } from "@/components/site/PortfolioHighlights";

export const Route = createFileRoute("/")({
  component: Index,
});

const card =
  "rounded-2xl border border-border bg-card p-6 shadow-card transition-shadow hover:shadow-card-hover";

function Index() {
  const { competences, experiences, liensSociaux, profil, projets } = usePortfolioContent();
  const { status: publishedStatus } = usePublishedProfileStatus();

  return (
    <>
      {/* Hero */}
      <section className="pt-28 pb-12 md:pt-32 md:pb-16 lg:pb-24">
        <div className="mx-auto grid max-w-[1152px] items-center gap-12 px-4 md:px-8 lg:grid-cols-12 lg:px-12">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium text-muted-foreground">
              <MapPin className="h-4 w-4 text-highlight" aria-hidden /> {profil.localisation}
            </p>
            <h1 className="mt-6 text-4xl font-bold md:text-5xl lg:text-[56px]">{profil.nom}</h1>
            <p className="mt-3 font-heading text-xl font-semibold text-primary md:text-2xl">
              {profil.titre}
            </p>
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
            <p className="mt-5 max-w-[60ch] text-base text-muted-foreground md:text-lg">
              {profil.accroche}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#projets"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Voir mes projets <ArrowRight className="h-4 w-4" aria-hidden />
              </a>
              <a
                href="#contact"
                className="inline-flex h-11 items-center rounded-lg border border-input px-5 font-semibold hover:bg-muted"
              >
                Me contacter
              </a>
            </div>
          </div>
          <div className="lg:col-span-5">
            <NetworkHero />
          </div>
        </div>
      </section>

      <Section id="a-propos" eyebrow="01" title="À propos" muted compact titleFrame>
        <Reveal className="w-full space-y-4 rounded-2xl border border-white/25 bg-footer-background p-6 text-base text-white shadow-card transition-shadow hover:shadow-card-hover md:space-y-5 md:p-8">
          {profil.aPropos.map((p) => (
            <AboutParagraph key={p} text={p} />
          ))}
        </Reveal>
      </Section>

      <Section
        id="competences"
        eyebrow="02"
        title="Compétences"
        intro="Les outils que j'utilise, regroupés par domaine."
      >
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {competences.map((cat, idx) => (
            <li key={cat.categorie}>
              <Reveal className={`${card} h-full`}>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-xl font-semibold">{cat.categorie}</h3>
                  <span aria-hidden className="font-heading text-sm text-muted-foreground">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>
                <ul className="mt-5 space-y-3">
                  {cat.competences.map((s) => {
                    const Icon = skillIcons[s.icone];
                    return (
                      <li
                        key={s.nom}
                        className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-primary">
                          {typeof Icon === "string" ? (
                            <img src={Icon} alt="" className="h-4 w-4" aria-hidden />
                          ) : (
                            <Icon className="h-4 w-4" aria-hidden />
                          )}
                        </span>
                        <span className="min-w-0">{s.nom}</span>
                        {s.niveau && (
                          <span className="rounded-lg border border-border px-2 py-0.5 text-xs">
                            {s.niveau}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Reveal>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="projets"
        eyebrow="03"
        title="Projets"
        intro="Une sélection de projets académiques et personnels."
        royal
      >
        {projets.length === 0 ? (
          <p className="text-white/80">Les projets seront bientôt présentés ici.</p>
        ) : (
          <ul className="grid auto-rows-fr gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projets.map((p) => (
              <li key={p.slug}>
                <Reveal className="flex h-full flex-col overflow-hidden rounded-2xl border border-white bg-white/5 shadow-card transition-shadow hover:shadow-card-hover">
                  <div className="h-[calc((100vw-32px)*1.25)] min-h-0 w-full flex-none overflow-hidden bg-project-detail-active p-4 md:h-[calc((100vw-88px)*0.625)] lg:h-[calc((min(100vw,1152px)-144px)*0.416667)]">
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
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-sm text-white/80">{p.contexte}</p>
                    <h3 className="mt-2 text-xl font-semibold text-white">{p.titre}</h3>
                    <p className="mt-2 line-clamp-3 text-white/80">{p.resume}</p>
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
        <CreationGalleries />
      </Section>

      <Section id="parcours" eyebrow="04" title="Expériences et formations">
        <ol className="relative space-y-8 border-l border-border pl-8 md:ml-4">
          {experiences.map((e) => {
            const Icon = e.type === "Formation" ? GraduationCap : Briefcase;
            return (
              <li key={e.intitule} className="relative">
                <span className="absolute -left-[3.05rem] flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-primary shadow-card">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <Reveal className={card}>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-semibold ${e.type === "Formation" ? "bg-secondary text-secondary-foreground" : "bg-highlight text-on-accent"}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden /> {e.type}
                    </span>
                    <span className="text-muted-foreground">{e.periode}</span>
                  </div>
                  <h3 className="mt-3 text-xl font-semibold md:text-2xl">{e.intitule}</h3>
                  <p className="mt-1 text-muted-foreground">
                    {e.organisation} · {e.lieu}
                  </p>
                  {e.description && <RichText text={e.description} className="mt-4 space-y-2" />}
                </Reveal>
              </li>
            );
          })}
        </ol>
      </Section>

      <CertificationsSection />

      <Section
        id="contact"
        eyebrow="06"
        title="Contact"
        intro="Un stage, un emploi ou un projet ? Écrivez-moi, je vous réponds rapidement."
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
          <strong key={index} className="font-semibold text-white">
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
