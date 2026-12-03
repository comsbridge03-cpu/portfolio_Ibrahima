import { useEffect, useState } from "react";
import { Award, ExternalLink } from "lucide-react";
import { Section } from "@/components/site/Section";
import { readPublishedCertifications, readPublishedProfileStatus } from "@/lib/publicData";

type PublicStatus = { label: string; message: string | null };
type PublicCertificate = {
  id: string;
  title: string;
  issuer: string;
  issued_on: string | null;
  credential_url: string | null;
};

export function ProfileStatusBadge() {
  const [status, setStatus] = useState<PublicStatus | null>(null);
  useEffect(() => {
    let active = true;
    void readPublishedProfileStatus()
      .then((data) => {
        if (active) setStatus(data[0] ?? null);
      })
      .catch(() => {
        if (active) setStatus(null);
      });
    return () => {
      active = false;
    };
  }, []);
  if (!status) return null;
  return (
    <div className="mt-4">
      <span className="inline-flex items-center gap-2 rounded-full border border-success/30 bg-success/10 px-3 py-1.5 text-sm font-semibold text-success">
        <span aria-hidden className="h-2 w-2 rounded-full bg-success" />
        {status.label}
      </span>
      {status.message && <p className="mt-2 text-sm text-muted-foreground">{status.message}</p>}
    </div>
  );
}

export function CertificationsSection() {
  const [certificates, setCertificates] = useState<PublicCertificate[]>([]);
  useEffect(() => {
    let active = true;
    void readPublishedCertifications()
      .then((data) => {
        if (active) setCertificates(data as PublicCertificate[]);
      })
      .catch(() => {
        if (active) setCertificates([]);
      });
    return () => {
      active = false;
    };
  }, []);
  if (!certificates.length) return null;
  return (
    <Section
      id="certifications"
      eyebrow="05"
      title="Certifications"
      intro="Les certifications et attestations sÃ©lectionnÃ©es."
    >
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {certificates.map((certificate) => (
          <li
            key={certificate.id}
            className="rounded-2xl border border-border bg-card p-5 shadow-card"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-highlight/10 text-highlight">
              <Award className="h-5 w-5" aria-hidden />
            </span>
            <h3 className="mt-4 text-lg font-semibold">{certificate.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{certificate.issuer}</p>
            {certificate.issued_on && (
              <p className="mt-2 text-xs text-muted-foreground">
                Obtenue le{" "}
                {new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(
                  new Date(`${certificate.issued_on}T12:00:00`),
                )}
              </p>
            )}
            {certificate.credential_url && (
              <a
                href={certificate.credential_url}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary underline"
              >
                <ExternalLink className="h-4 w-4" aria-hidden /> VÃ©rifier la certification
              </a>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}

