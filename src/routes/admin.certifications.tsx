import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import type { Certification } from "@/lib/admin-content";
import { getErrorMessage } from "@/lib/admin-content";
import {
  createStoragePath,
  getAdminFileUrl,
  removeAdminFiles,
  uploadAdminFile,
} from "@/lib/admin-storage";
import { requireAdminRoute } from "@/lib/admin-route";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";

export const Route = createFileRoute("/admin/certifications")({
  beforeLoad: requireAdminRoute,
  head: () => ({
    meta: [
      { title: "Certifications | Administration" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: CertificationsPage,
});

function CertificationsPage() {
  const { adminEmail } = Route.useRouteContext();
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [editing, setEditing] = useState<Certification | null>(null);
  const [title, setTitle] = useState("");
  const [issuer, setIssuer] = useState("");
  const [issuedOn, setIssuedOn] = useState("");
  const [expiresOn, setExpiresOn] = useState("");
  const [credentialId, setCredentialId] = useState("");
  const [credentialUrl, setCredentialUrl] = useState("");
  const [position, setPosition] = useState("0");
  const [published, setPublished] = useState(false);
  const [certificate, setCertificate] = useState<File | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [removeCertificate, setRemoveCertificate] = useState(false);
  const [removeImage, setRemoveImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState("");
  const [warningMessage, setWarningMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadCertifications() {
    setLoading(true);
    setErrorMessage("");
    try {
      const { data, error } = await getBrowserSupabaseClient()
        .from("certifications")
        .select("*")
        .order("position", { ascending: true })
        .order("issued_on", { ascending: false });
      if (error) {
        throw error;
      }
      setCertifications(data ?? []);
    } catch (error) {
      console.error("Failed to load certifications.", error);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadCertifications();
  }, []);

  function resetForm() {
    setEditing(null);
    setTitle("");
    setIssuer("");
    setIssuedOn("");
    setExpiresOn("");
    setCredentialId("");
    setCredentialUrl("");
    setPosition("0");
    setPublished(false);
    setCertificate(null);
    setImage(null);
    setRemoveCertificate(false);
    setRemoveImage(false);
    setUploadProgress(null);
  }

  function editCertification(certification: Certification) {
    setEditing(certification);
    setTitle(certification.title);
    setIssuer(certification.issuer);
    setIssuedOn(certification.issued_on ?? "");
    setExpiresOn(certification.expires_on ?? "");
    setCredentialId(certification.credential_id ?? "");
    setCredentialUrl(certification.credential_url ?? "");
    setPosition(String(certification.position));
    setPublished(certification.is_published);
    setCertificate(null);
    setImage(null);
    setRemoveCertificate(false);
    setRemoveImage(false);
    setUploadProgress(null);
    setErrorMessage("");
    setWarningMessage("");
    setSuccessMessage("");
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage("");
    setWarningMessage("");
    setSuccessMessage("");

    const parsedPosition = Number(position);
    const verificationUrl = credentialUrl.trim();
    if (!Number.isInteger(parsedPosition)) {
      setErrorMessage("L’ordre d’affichage doit être un nombre entier.");
      setPending(false);
      return;
    }
    if (verificationUrl && !isHttpUrl(verificationUrl)) {
      setErrorMessage("Le lien de vérification doit commencer par http:// ou https://.");
      setPending(false);
      return;
    }
    if (issuedOn && expiresOn && expiresOn < issuedOn) {
      setErrorMessage("La date d’expiration doit être postérieure à la date d’obtention.");
      setPending(false);
      return;
    }

    const uploadedPaths: string[] = [];
    try {
      let nextFilePath = removeCertificate ? null : (editing?.file_path ?? null);
      let nextImagePath = removeImage ? null : (editing?.image_path ?? null);
      if (certificate) {
        const path = createStoragePath(certificate);
        setUploadProgress(0);
        await uploadAdminFile("certifications", path, certificate, setUploadProgress);
        uploadedPaths.push(path);
        nextFilePath = path;
      }
      if (image) {
        const path = createStoragePath(image);
        setUploadProgress(0);
        await uploadAdminFile("certifications", path, image, setUploadProgress);
        uploadedPaths.push(path);
        nextImagePath = path;
      }

      const payload = {
        title: title.trim(),
        issuer: issuer.trim(),
        issued_on: issuedOn || null,
        expires_on: expiresOn || null,
        credential_id: credentialId.trim() || null,
        credential_url: verificationUrl || null,
        file_path: nextFilePath,
        image_path: nextImagePath,
        position: parsedPosition,
        is_published: published,
      };
      const supabase = getBrowserSupabaseClient();
      const result = editing
        ? await supabase
            .from("certifications")
            .update(payload)
            .eq("id", editing.id)
            .select("id")
            .single()
        : await supabase.from("certifications").insert(payload).select("id").single();
      if (result.error) {
        throw result.error;
      }

      setSuccessMessage(editing ? "Certification mise à jour." : "Certification créée.");
      try {
        await removeAdminFiles("certifications", [
          certificate ? editing?.file_path : removeCertificate ? editing?.file_path : null,
          image ? editing?.image_path : removeImage ? editing?.image_path : null,
        ]);
      } catch (error) {
        console.error("Saved certification but failed to clean up replaced files.", error);
        setWarningMessage(getErrorMessage(error));
      }
      resetForm();
      await loadCertifications();
    } catch (error) {
      console.error("Failed to save certification.", error);
      if (uploadedPaths.length > 0) {
        try {
          await removeAdminFiles("certifications", uploadedPaths);
        } catch (cleanupError) {
          console.error("Failed to clean up an incomplete certification upload.", cleanupError);
          setWarningMessage(getErrorMessage(cleanupError));
        }
      }
      setErrorMessage(getErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(certification: Certification) {
    if (
      !window.confirm(`Supprimer la certification « ${certification.title} » et ses fichiers ?`)
    ) {
      return;
    }

    setErrorMessage("");
    setWarningMessage("");
    setSuccessMessage("");
    try {
      const { error } = await getBrowserSupabaseClient()
        .from("certifications")
        .delete()
        .eq("id", certification.id);
      if (error) {
        throw error;
      }
      setSuccessMessage("Certification supprimée.");
      try {
        await removeAdminFiles("certifications", [
          certification.file_path,
          certification.image_path,
        ]);
      } catch (error) {
        console.error("Deleted certification row but failed to remove its files.", error);
        setWarningMessage(getErrorMessage(error));
      }
      await loadCertifications();
    } catch (error) {
      console.error("Failed to delete certification.", error);
      setErrorMessage(getErrorMessage(error));
    }
  }

  async function createDownloadLink(path: string) {
    setErrorMessage("");
    try {
      const url = await getAdminFileUrl("certifications", path);
      setSignedUrls((current) => ({ ...current, [path]: url }));
    } catch (error) {
      console.error("Failed to create a certification download link.", error);
      setErrorMessage(getErrorMessage(error));
    }
  }

  return (
    <AdminShell active="certifications" adminEmail={adminEmail} title="Certifications">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]">
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Certifications et attestations
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Les certificats restent privés lorsqu’ils ne sont pas publiés.
              </p>
            </div>
            <button
              className="min-h-10 rounded-lg bg-[#1C398F] px-4 text-sm font-semibold text-white hover:bg-[#172f76]"
              onClick={() => {
                resetForm();
                setErrorMessage("");
                setWarningMessage("");
                setSuccessMessage("");
              }}
              type="button"
            >
              Ajouter une certification
            </button>
          </div>

          {loading ? (
            <p className="mt-6 text-sm text-slate-600" role="status">
              Chargement…
            </p>
          ) : certifications.length === 0 ? (
            <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              Aucune certification n’a encore été ajoutée.
            </p>
          ) : (
            <ul className="mt-5 divide-y divide-slate-100">
              {certifications.map((certification) => (
                <li className="py-4" key={certification.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{certification.title}</p>
                      <p className="mt-1 text-sm text-slate-600">{certification.issuer}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {certification.issued_on ?? "Date non renseignée"} · ordre d’affichage :{" "}
                        {certification.position} ·{" "}
                        {certification.is_published ? "publiée" : "privée"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        className="min-h-9 rounded-lg border border-slate-300 px-3 text-sm hover:bg-slate-50"
                        onClick={() => editCertification(certification)}
                        type="button"
                      >
                        Modifier
                      </button>
                      <button
                        className="min-h-9 rounded-lg border border-red-200 px-3 text-sm text-red-700 hover:bg-red-50"
                        onClick={() => void handleDelete(certification)}
                        type="button"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-3 text-sm">
                    {certification.credential_url && (
                      <a
                        className="font-medium text-[#1C398F] underline"
                        href={certification.credential_url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Vérifier
                      </a>
                    )}
                    {certification.file_path && !signedUrls[certification.file_path] && (
                      <button
                        className="font-medium text-[#1C398F] underline"
                        onClick={() => void createDownloadLink(certification.file_path!)}
                        type="button"
                      >
                        Créer un lien temporaire
                      </button>
                    )}
                    {certification.file_path && signedUrls[certification.file_path] && (
                      <a
                        className="font-medium text-[#1C398F] underline"
                        href={signedUrls[certification.file_path]}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Consulter le certificat
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            {editing ? "Modifier la certification" : "Nouvelle certification"}
          </h2>
          <form className="mt-5 space-y-4" onSubmit={handleSave}>
            <label className="block text-sm font-medium text-slate-700">
              Nom de la certification
              <input
                className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 px-3"
                maxLength={200}
                onChange={(event) => setTitle(event.currentTarget.value)}
                required
                value={title}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Organisme certificateur
              <input
                className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 px-3"
                maxLength={200}
                onChange={(event) => setIssuer(event.currentTarget.value)}
                required
                value={issuer}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Date d’obtention
                <input
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 px-3"
                  onChange={(event) => setIssuedOn(event.currentTarget.value)}
                  type="date"
                  value={issuedOn}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Date d’expiration
                <input
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 px-3"
                  onChange={(event) => setExpiresOn(event.currentTarget.value)}
                  type="date"
                  value={expiresOn}
                />
              </label>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              Numéro de certification (facultatif)
              <input
                className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 px-3"
                onChange={(event) => setCredentialId(event.currentTarget.value)}
                value={credentialId}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Lien de vérification (facultatif)
              <input
                className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 px-3"
                onChange={(event) => setCredentialUrl(event.currentTarget.value)}
                placeholder="https://…"
                type="url"
                value={credentialUrl}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Certificat ou attestation PDF (max. 10 Mo)
              <input
                accept="application/pdf,.pdf"
                className="mt-1.5 block w-full text-sm"
                onChange={(event) => setCertificate(event.currentTarget.files?.[0] ?? null)}
                type="file"
              />
            </label>
            {editing?.file_path && (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  checked={removeCertificate}
                  onChange={(event) => setRemoveCertificate(event.currentTarget.checked)}
                  type="checkbox"
                />
                Supprimer le certificat actuel
              </label>
            )}
            <label className="block text-sm font-medium text-slate-700">
              Logo ou image (max. 10 Mo)
              <input
                accept="image/*"
                className="mt-1.5 block w-full text-sm"
                onChange={(event) => setImage(event.currentTarget.files?.[0] ?? null)}
                type="file"
              />
            </label>
            {editing?.image_path && (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  checked={removeImage}
                  onChange={(event) => setRemoveImage(event.currentTarget.checked)}
                  type="checkbox"
                />
                Supprimer l’image actuelle
              </label>
            )}
            <label className="block text-sm font-medium text-slate-700">
              Ordre d’affichage
              <input
                className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 px-3"
                onChange={(event) => setPosition(event.currentTarget.value)}
                required
                type="number"
                value={position}
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                checked={published}
                onChange={(event) => setPublished(event.currentTarget.checked)}
                type="checkbox"
              />
              Publier cette certification
            </label>
            {uploadProgress !== null && (
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-600">
                  <span>Téléversement</span>
                  <span>{uploadProgress}%</span>
                </div>
                <progress
                  aria-label="Progression du téléversement"
                  className="h-2 w-full accent-[#1C398F]"
                  max={100}
                  value={uploadProgress}
                />
              </div>
            )}
            {errorMessage && (
              <p
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                role="alert"
              >
                {errorMessage}
              </p>
            )}
            {warningMessage && (
              <p
                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
                role="alert"
              >
                {warningMessage}
              </p>
            )}
            {successMessage && (
              <p
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
                role="status"
              >
                {successMessage}
              </p>
            )}
            <div className="flex gap-2">
              <button
                className="min-h-11 flex-1 rounded-lg bg-[#1C398F] px-4 font-semibold text-white hover:bg-[#172f76] disabled:opacity-60"
                disabled={pending}
                type="submit"
              >
                {pending ? "Enregistrement…" : editing ? "Enregistrer" : "Créer"}
              </button>
              {editing && (
                <button
                  className="min-h-11 rounded-lg border border-slate-300 px-4"
                  onClick={resetForm}
                  type="button"
                >
                  Annuler
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
    </AdminShell>
  );
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
