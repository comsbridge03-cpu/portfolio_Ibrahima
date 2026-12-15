import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import {
  getErrorMessage,
  slugify,
  type LearningResource,
  type ResourceCategory,
} from "@/lib/admin-content";
import {
  createStoragePath,
  getAdminFileUrl,
  removeAdminFiles,
  uploadAdminFile,
} from "@/lib/admin-storage";
import { requireAdminRoute } from "@/lib/admin-route";
import { getBrowserSupabaseClient } from "@/lib/supabase-browser";

export const Route = createFileRoute("/admin/resources")({
  beforeLoad: requireAdminRoute,
  head: () => ({
    meta: [
      { title: "Ressources pédagogiques | Administration" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: LearningResourcesPage,
});

const resourceTypes = [
  ["document", "Document"],
  ["video", "Vidéo"],
  ["article", "Article"],
  ["tutorial", "Tutoriel"],
  ["training", "Formation"],
  ["website", "Site éducatif"],
  ["other", "Autre"],
] as const;

function LearningResourcesPage() {
  const { adminEmail } = Route.useRouteContext();
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [categories, setCategories] = useState<ResourceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [editing, setEditing] = useState<LearningResource | null>(null);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [summary, setSummary] = useState("");
  const [resourceType, setResourceType] = useState("document");
  const [externalUrl, setExternalUrl] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [position, setPosition] = useState("0");
  const [published, setPublished] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [removeFile, setRemoveFile] = useState(false);
  const [removeCover, setRemoveCover] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState("");
  const [warningMessage, setWarningMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadData() {
    setLoading(true);
    setErrorMessage("");
    try {
      const supabase = getBrowserSupabaseClient();
      const [resourceResult, categoryResult] = await Promise.all([
        supabase
          .from("learning_resources")
          .select("*")
          .order("position", { ascending: true })
          .order("created_at", { ascending: false }),
        supabase
          .from("resource_categories")
          .select("*")
          .order("position", { ascending: true })
          .order("name", { ascending: true }),
      ]);
      if (resourceResult.error) {
        throw resourceResult.error;
      }
      if (categoryResult.error) {
        throw categoryResult.error;
      }
      setResources(resourceResult.data ?? []);
      setCategories(categoryResult.data ?? []);
    } catch (error) {
      console.error("Failed to load learning resources.", error);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const visibleResources = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return resources.filter((resource) => {
      const matchesQuery =
        !normalizedQuery ||
        `${resource.title} ${resource.summary ?? ""} ${resource.slug}`
          .toLocaleLowerCase()
          .includes(normalizedQuery);
      const matchesCategory = !categoryFilter || resource.category_id === categoryFilter;
      return matchesQuery && matchesCategory;
    });
  }, [resources, query, categoryFilter]);

  function resetForm() {
    setEditing(null);
    setTitle("");
    setSlug("");
    setSummary("");
    setResourceType("document");
    setExternalUrl("");
    setCategoryId("");
    setPosition("0");
    setPublished(false);
    setFile(null);
    setCover(null);
    setRemoveFile(false);
    setRemoveCover(false);
    setUploadProgress(null);
  }

  function editResource(resource: LearningResource) {
    setEditing(resource);
    setTitle(resource.title);
    setSlug(resource.slug);
    setSummary(resource.summary ?? "");
    setResourceType(resource.resource_type);
    setExternalUrl(resource.external_url ?? "");
    setCategoryId(resource.category_id ?? "");
    setPosition(String(resource.position));
    setPublished(resource.is_published);
    setFile(null);
    setCover(null);
    setRemoveFile(false);
    setRemoveCover(false);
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

    const resourceSlug = slugify(slug || title);
    const parsedPosition = Number(position);
    const normalizedUrl = externalUrl.trim();
    if (!resourceSlug) {
      setErrorMessage("Le titre doit contenir au moins une lettre ou un chiffre.");
      setPending(false);
      return;
    }
    if (!Number.isInteger(parsedPosition)) {
      setErrorMessage("L’ordre d’affichage doit être un nombre entier.");
      setPending(false);
      return;
    }
    if (normalizedUrl && !isHttpUrl(normalizedUrl)) {
      setErrorMessage("L’URL externe doit commencer par http:// ou https://.");
      setPending(false);
      return;
    }
    const retainedFilePath = Boolean(editing?.file_path && !removeFile);
    if (!normalizedUrl && !retainedFilePath && !file) {
      setErrorMessage("Ajoutez un lien externe ou un fichier à la ressource.");
      setPending(false);
      return;
    }

    const uploadedPaths: string[] = [];
    try {
      let nextFilePath = removeFile ? null : (editing?.file_path ?? null);
      let nextCoverPath = removeCover ? null : (editing?.cover_path ?? null);
      if (file) {
        const path = createStoragePath(file);
        setUploadProgress(0);
        await uploadAdminFile("learning-resources", path, file, setUploadProgress);
        uploadedPaths.push(path);
        nextFilePath = path;
      }
      if (cover) {
        const path = createStoragePath(cover);
        setUploadProgress(0);
        await uploadAdminFile("learning-resources", path, cover, setUploadProgress);
        uploadedPaths.push(path);
        nextCoverPath = path;
      }

      const payload = {
        category_id: categoryId || null,
        slug: resourceSlug,
        title: title.trim(),
        summary: summary.trim() || null,
        resource_type: resourceType,
        external_url: normalizedUrl || null,
        file_path: nextFilePath,
        cover_path: nextCoverPath,
        position: parsedPosition,
        is_published: published,
        published_at: published ? (editing?.published_at ?? new Date().toISOString()) : null,
      };
      const supabase = getBrowserSupabaseClient();
      const result = editing
        ? await supabase
            .from("learning_resources")
            .update(payload)
            .eq("id", editing.id)
            .select("id")
            .single()
        : await supabase.from("learning_resources").insert(payload).select("id").single();
      if (result.error) {
        throw result.error;
      }

      setSuccessMessage(editing ? "Ressource mise à jour." : "Ressource créée.");
      try {
        await removeAdminFiles("learning-resources", [
          file ? editing?.file_path : removeFile ? editing?.file_path : null,
          cover ? editing?.cover_path : removeCover ? editing?.cover_path : null,
        ]);
      } catch (error) {
        console.error("Saved resource but failed to clean up replaced files.", error);
        setWarningMessage(getErrorMessage(error));
      }
      resetForm();
      await loadData();
    } catch (error) {
      console.error("Failed to save learning resource.", error);
      if (uploadedPaths.length > 0) {
        try {
          await removeAdminFiles("learning-resources", uploadedPaths);
        } catch (cleanupError) {
          console.error("Failed to clean up an incomplete resource upload.", cleanupError);
          setWarningMessage(getErrorMessage(cleanupError));
        }
      }
      setErrorMessage(getErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(resource: LearningResource) {
    if (!window.confirm(`Supprimer « ${resource.title} » et ses fichiers ?`)) {
      return;
    }

    setErrorMessage("");
    setWarningMessage("");
    setSuccessMessage("");
    try {
      const { error } = await getBrowserSupabaseClient()
        .from("learning_resources")
        .delete()
        .eq("id", resource.id);
      if (error) {
        throw error;
      }
      setSuccessMessage("Ressource supprimée.");
      try {
        await removeAdminFiles("learning-resources", [resource.file_path, resource.cover_path]);
      } catch (error) {
        console.error("Deleted resource row but failed to remove its files.", error);
        setWarningMessage(getErrorMessage(error));
      }
      await loadData();
    } catch (error) {
      console.error("Failed to delete learning resource.", error);
      setErrorMessage(getErrorMessage(error));
    }
  }

  async function createDownloadLink(path: string) {
    setErrorMessage("");
    try {
      const url = await getAdminFileUrl("learning-resources", path);
      setSignedUrls((current) => ({ ...current, [path]: url }));
    } catch (error) {
      console.error("Failed to create a learning-resource download link.", error);
      setErrorMessage(getErrorMessage(error));
    }
  }

  return (
    <AdminShell active="resources" adminEmail={adminEmail} title="Ressources pédagogiques">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(20rem,0.7fr)]">
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Ressources</h2>
              <p className="mt-1 text-sm text-slate-600">
                Les fichiers joints sont privés et accessibles uniquement par un lien temporaire.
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
              Ajouter une ressource
            </button>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
            <label className="block text-sm font-medium text-slate-700">
              Rechercher
              <input
                className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 px-3"
                onChange={(event) => setQuery(event.currentTarget.value)}
                placeholder="Titre, description ou adresse courte"
                value={query}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Catégorie
              <select
                className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3"
                onChange={(event) => setCategoryFilter(event.currentTarget.value)}
                value={categoryFilter}
              >
                <option value="">Toutes</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {loading ? (
            <p className="mt-6 text-sm text-slate-600" role="status">
              Chargement…
            </p>
          ) : visibleResources.length === 0 ? (
            <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              Aucune ressource ne correspond à ces critères.
            </p>
          ) : (
            <ul className="mt-5 divide-y divide-slate-100">
              {visibleResources.map((resource) => (
                <li className="py-4" key={resource.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{resource.title}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {resourceTypes.find(([value]) => value === resource.resource_type)?.[1] ??
                          resource.resource_type}{" "}
                        ·{" "}
                        {categories.find((category) => category.id === resource.category_id)
                          ?.name ?? "Sans catégorie"}{" "}
                        · {resource.is_published ? "publiée" : "brouillon"}
                      </p>
                      {resource.summary && (
                        <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                          {resource.summary}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        className="min-h-9 rounded-lg border border-slate-300 px-3 text-sm hover:bg-slate-50"
                        onClick={() => editResource(resource)}
                        type="button"
                      >
                        Modifier
                      </button>
                      <button
                        className="min-h-9 rounded-lg border border-red-200 px-3 text-sm text-red-700 hover:bg-red-50"
                        onClick={() => void handleDelete(resource)}
                        type="button"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-3 text-sm">
                    {resource.external_url && (
                      <a
                        className="font-medium text-[#1C398F] underline"
                        href={resource.external_url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Ouvrir le lien externe
                      </a>
                    )}
                    {resource.file_path && !signedUrls[resource.file_path] && (
                      <button
                        className="font-medium text-[#1C398F] underline"
                        onClick={() => void createDownloadLink(resource.file_path!)}
                        type="button"
                      >
                        Créer un lien temporaire de téléchargement
                      </button>
                    )}
                    {resource.file_path && signedUrls[resource.file_path] && (
                      <a
                        className="font-medium text-[#1C398F] underline"
                        href={signedUrls[resource.file_path]}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Télécharger le fichier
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
            {editing ? "Modifier la ressource" : "Nouvelle ressource"}
          </h2>
          <form className="mt-5 space-y-4" onSubmit={handleSave}>
            <label className="block text-sm font-medium text-slate-700">
              Titre
              <input
                className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 px-3"
                maxLength={200}
                onChange={(event) => setTitle(event.currentTarget.value)}
                required
                value={title}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Adresse courte de la ressource
              <input
                className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 px-3"
                onChange={(event) => setSlug(event.currentTarget.value)}
                placeholder={slugify(title)}
                value={slug}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Description
              <textarea
                className="mt-1.5 min-h-24 w-full rounded-lg border border-slate-300 px-3 py-2"
                maxLength={5000}
                onChange={(event) => setSummary(event.currentTarget.value)}
                value={summary}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Type de ressource
                <select
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3"
                  onChange={(event) => setResourceType(event.currentTarget.value)}
                  value={resourceType}
                >
                  {resourceTypes.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Catégorie
                <select
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3"
                  onChange={(event) => setCategoryId(event.currentTarget.value)}
                  value={categoryId}
                >
                  <option value="">Sans catégorie</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              URL externe (facultative si un fichier est joint)
              <input
                className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 px-3"
                onChange={(event) => setExternalUrl(event.currentTarget.value)}
                placeholder="https://…"
                type="url"
                value={externalUrl}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Fichier pédagogique (max. 10 Mo)
              <input
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.txt,.csv,image/*"
                className="mt-1.5 block w-full text-sm"
                onChange={(event) => setFile(event.currentTarget.files?.[0] ?? null)}
                type="file"
              />
            </label>
            {editing?.file_path && (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  checked={removeFile}
                  onChange={(event) => setRemoveFile(event.currentTarget.checked)}
                  type="checkbox"
                />
                Supprimer le fichier actuel
              </label>
            )}
            <label className="block text-sm font-medium text-slate-700">
              Image de couverture (facultative)
              <input
                accept="image/*"
                className="mt-1.5 block w-full text-sm"
                onChange={(event) => setCover(event.currentTarget.files?.[0] ?? null)}
                type="file"
              />
            </label>
            {editing?.cover_path && (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  checked={removeCover}
                  onChange={(event) => setRemoveCover(event.currentTarget.checked)}
                  type="checkbox"
                />
                Supprimer la miniature actuelle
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
              Publier cette ressource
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
