import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, Star, Trash2, Video } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getErrorMessage } from "@/lib/admin-content";
import {
  getProjectMediaLabel,
  getProjectMediaUrl,
  PORTFOLIO_MEDIA_BUCKET,
  type PortfolioMediaKind,
  validatePortfolioMediaFile,
} from "@/lib/portfolio-media";
import { removeAdminFiles } from "@/lib/admin-storage";
import { getProjectMediaKind, uploadProjectMediaFile } from "@/lib/project-media-upload";
import type { Project, ProjectMedia } from "@/lib/portfolio-schema";

export interface StagedMediaFile {
  id: string;
  file: File;
}

interface ProjectMediaManagerProps {
  project: Project;
  onSaveProject: (project: Project) => Promise<boolean>;
}

interface ProjectMediaSelectionProps {
  projectTitle: string;
  selectedFiles: StagedMediaFile[];
  onSelectedFilesChange: (files: StagedMediaFile[]) => void;
  onError: (message: string) => void;
  disabled?: boolean;
  uploadProgress?: number | null;
  heading?: string;
  description?: string;
  addButtonLabel?: string;
  uploadButtonLabel?: string;
  onUpload?: () => void;
}

const allMediaAccept =
  ".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.mov,image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime";

export function ProjectMediaSelection({
  projectTitle,
  selectedFiles,
  onSelectedFilesChange,
  onError,
  disabled = false,
  uploadProgress,
  heading,
  description,
  addButtonLabel = "Choisir des fichiers",
  uploadButtonLabel,
  onUpload,
}: ProjectMediaSelectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    const nextPreviewUrls = Object.fromEntries(
      selectedFiles.map(({ id, file }) => [id, URL.createObjectURL(file)]),
    );
    setPreviewUrls(nextPreviewUrls);

    return () => {
      Object.values(nextPreviewUrls).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [selectedFiles]);

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;

    try {
      files.forEach((file) => validatePortfolioMediaFile(file, getProjectMediaKind(file)));
    } catch (error) {
      onError(getErrorMessage(error));
      return;
    }

    onError("");
    onSelectedFilesChange([
      ...selectedFiles,
      ...files.map((file) => ({ id: crypto.randomUUID(), file })),
    ]);
  }

  return (
    <div className="space-y-3">
      {heading && <h3 className="text-sm font-semibold text-slate-900">{heading}</h3>}
      {description && <p className="text-sm text-slate-600">{description}</p>}
      <div className="flex flex-wrap gap-3">
        <input
          accept={allMediaAccept}
          aria-label={`Sélectionner des médias pour ${projectTitle}`}
          className="sr-only"
          multiple
          onChange={handleFiles}
          ref={fileInputRef}
          type="file"
        />
        <button
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1C398F] px-4 text-sm font-semibold text-white transition hover:bg-[#172f76] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={disabled}
          onClick={() => {
            onError("");
            fileInputRef.current?.click();
          }}
          type="button"
        >
          <ImagePlus aria-hidden className="h-4 w-4" />
          {addButtonLabel}
        </button>
        {onUpload && (
          <button
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#1C398F] px-4 text-sm font-semibold text-[#1C398F] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={disabled || selectedFiles.length === 0}
            onClick={onUpload}
            type="button"
          >
            <Video aria-hidden className="h-4 w-4" />
            {uploadButtonLabel ?? "Envoyer les médias"}
          </button>
        )}
      </div>

      {selectedFiles.length > 0 && (
        <section aria-label="Fichiers sélectionnés" className="space-y-3">
          <h4 className="text-sm font-semibold text-slate-800">
            À envoyer ({selectedFiles.length})
          </h4>
          <ul className="grid gap-3 sm:grid-cols-2">
            {selectedFiles.map(({ id, file }) => {
              const kind = getProjectMediaKind(file);
              return (
                <li
                  className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 p-3"
                  key={id}
                >
                  {kind === "videos" ? (
                    <video
                      aria-label={`Aperçu de ${file.name}`}
                      className="h-20 w-24 shrink-0 rounded-lg bg-slate-950 object-contain"
                      controls
                      playsInline
                      preload="metadata"
                      src={previewUrls[id]}
                    />
                  ) : (
                    <img
                      alt={`Aperçu de ${file.name}`}
                      className="h-20 w-24 shrink-0 rounded-lg bg-slate-100 object-contain"
                      src={previewUrls[id]}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800" title={file.name}>
                      {file.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {kind === "videos" ? "Vidéo" : "Image"} ·{" "}
                      {(file.size / (1024 * 1024)).toFixed(1)} Mo
                    </p>
                  </div>
                  <button
                    aria-label={`Retirer ${file.name} avant l’envoi`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                    disabled={disabled}
                    onClick={() =>
                      onSelectedFilesChange(selectedFiles.filter((entry) => entry.id !== id))
                    }
                    type="button"
                  >
                    <Trash2 aria-hidden className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {uploadProgress !== undefined && uploadProgress !== null && (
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
    </div>
  );
}

export function ProjectMediaManager({ project, onSaveProject }: ProjectMediaManagerProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [altDrafts, setAltDrafts] = useState<Record<string, string>>({});
  const [selectedFiles, setSelectedFiles] = useState<StagedMediaFile[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const gallery = useMemo(() => project.gallery ?? [], [project.gallery]);
  const projectId = project.id ?? project.slug;

  useEffect(() => {
    let active = true;
    setUrls({});
    setAltDrafts(Object.fromEntries(gallery.map((media) => [media.id, media.alt ?? ""])));

    void Promise.allSettled(
      gallery.map(async (media) => [media.id, await getProjectMediaUrl(media.path)] as const),
    ).then((results) => {
      if (!active) return;
      const nextUrls: Record<string, string> = {};
      let failed = false;
      for (const result of results) {
        if (result.status === "fulfilled") {
          nextUrls[result.value[0]] = result.value[1];
        } else {
          failed = true;
          console.error("Failed to load a project media preview.", result.reason);
        }
      }
      setUrls(nextUrls);
      if (failed) {
        setErrorMessage(
          "Certains aperçus ne sont pas accessibles. Vérifiez la politique de lecture du bucket portfolio-media.",
        );
      }
    });

    return () => {
      active = false;
    };
  }, [gallery, open, project.slug]);

  async function uploadSelectedFiles() {
    if (!selectedFiles.length) return;

    setPending(true);
    setUploadProgress(0);
    let uploadedCount = 0;
    const totalBytes = selectedFiles.reduce((total, { file }) => total + file.size, 0);
    let completedBytes = 0;
    let nextGallery = [...gallery];
    setErrorMessage("");
    setSuccessMessage("");

    try {
      for (const stagedFile of selectedFiles) {
        const { file } = stagedFile;
        const updatedProject = await uploadProjectMediaFile(
          { ...project, id: projectId, gallery: nextGallery },
          file,
          onSaveProject,
          (progress) => {
            const overallProgress = Math.round(
              ((completedBytes + (file.size * progress) / 100) / totalBytes) * 100,
            );
            setUploadProgress(Math.min(100, overallProgress));
          },
        );
        nextGallery = updatedProject.gallery ?? [];
        uploadedCount += 1;
        completedBytes += file.size;
        setSelectedFiles((current) => current.filter(({ id }) => id !== stagedFile.id));
      }

      setSuccessMessage(
        `${uploadedCount} média${uploadedCount === 1 ? "" : "s"} ajouté${uploadedCount === 1 ? "" : "s"} et publié${uploadedCount === 1 ? "" : "s"}.`,
      );
    } catch (error) {
      console.error("Failed to add project media.", error);
      setErrorMessage(
        uploadedCount > 0
          ? `${uploadedCount} média${uploadedCount === 1 ? "" : "s"} ajouté${uploadedCount === 1 ? "" : "s"}. ${getErrorMessage(error)}`
          : getErrorMessage(error),
      );
    } finally {
      setPending(false);
      setUploadProgress(null);
    }
  }

  async function saveAlt(media: ProjectMedia) {
    const alt = altDrafts[media.id]?.trim() ?? "";
    const updatedProject: Project = {
      ...project,
      id: projectId,
      gallery: gallery.map((entry) =>
        entry.id === media.id ? { ...entry, alt: alt || undefined } : entry,
      ),
    };
    setErrorMessage("");
    setSuccessMessage("");
    setPending(true);
    try {
      if (await onSaveProject(updatedProject)) {
        setSuccessMessage("Description du média enregistrée.");
      }
    } finally {
      setPending(false);
    }
  }

  async function chooseCover(media: ProjectMedia) {
    setErrorMessage("");
    setSuccessMessage("");
    setPending(true);
    try {
      if (await onSaveProject({ ...project, id: projectId, coverMediaId: media.id })) {
        setSuccessMessage("Image de couverture mise à jour.");
      }
    } finally {
      setPending(false);
    }
  }

  async function deleteMedia(media: ProjectMedia) {
    const label = getProjectMediaLabel(media);
    if (!window.confirm(`Supprimer « ${label} » de la galerie de ${project.titre} ?`)) return;

    const remaining = gallery.filter((entry) => entry.id !== media.id);
    const nextCover =
      project.coverMediaId === media.id
        ? remaining.find((entry) => entry.kind === "photo")?.id
        : project.coverMediaId;
    const updatedProject: Project = {
      ...project,
      id: projectId,
      gallery: remaining,
      coverMediaId: nextCover,
    };

    setErrorMessage("");
    setSuccessMessage("");
    setPending(true);
    try {
      if (!(await onSaveProject(updatedProject))) return;
      setSuccessMessage("Média retiré du projet.");
      try {
        await removeAdminFiles(PORTFOLIO_MEDIA_BUCKET, [media.path]);
      } catch (error) {
        console.error(
          "Removed project media metadata but failed to delete its storage object.",
          error,
        );
        setErrorMessage(
          "Le média a été retiré du projet, mais sa suppression dans Supabase Storage a échoué.",
        );
      }
    } finally {
      setPending(false);
    }
  }

  const photoCount = gallery.filter((media) => media.kind === "photo").length;
  const videoCount = gallery.filter((media) => media.kind === "video").length;

  return (
    <>
      <button
        aria-label={`Ajouter un média au projet ${project.titre}`}
        className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        onClick={() => {
          setErrorMessage("");
          setSuccessMessage("");
          setOpen(true);
        }}
        type="button"
      >
        <ImagePlus aria-hidden className="h-4 w-4" />
        Ajouter un média
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{gallery.length}</span>
      </button>
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto border-slate-200 bg-white text-slate-900">
          <DialogHeader className="pr-8">
            <DialogTitle>Galerie — {project.titre}</DialogTitle>
            <DialogDescription>
              Choisissez des images ou des vidéos depuis votre ordinateur. Les médias apparaissent
              sur la page publique après leur envoi. Images : JPG, PNG, WebP ou GIF (10 Mo max).
              Vidéos : MP4, WebM ou MOV (50 Mo max).
            </DialogDescription>
          </DialogHeader>

          <ProjectMediaSelection
            addButtonLabel="Choisir des fichiers"
            disabled={pending}
            onError={(message) => {
              setErrorMessage(message);
              if (!message) setSuccessMessage("");
            }}
            onSelectedFilesChange={setSelectedFiles}
            onUpload={() => void uploadSelectedFiles()}
            projectTitle={project.titre}
            selectedFiles={selectedFiles}
            uploadButtonLabel={
              selectedFiles.length > 0
                ? `Envoyer ${selectedFiles.length} média${selectedFiles.length === 1 ? "" : "s"}`
                : "Envoyer les médias"
            }
            uploadProgress={uploadProgress}
          />
          {errorMessage && (
            <p
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              role="alert"
            >
              {errorMessage}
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

          <div className="grid gap-3 sm:grid-cols-2">
            <p className="text-sm text-slate-600">
              {photoCount} photo{photoCount === 1 ? "" : "s"} · {videoCount} vidéo
              {videoCount === 1 ? "" : "s"}
            </p>
            {gallery.length === 0 && (
              <p className="text-sm text-slate-500 sm:text-right">
                Enregistrez d’abord les informations du projet, puis ajoutez ses médias ici.
              </p>
            )}
          </div>

          {gallery.length > 0 && (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {gallery.map((media) => {
                const label = getProjectMediaLabel(media);
                const isCover = project.coverMediaId === media.id;
                return (
                  <li className="overflow-hidden rounded-xl border border-slate-200" key={media.id}>
                    {media.kind === "photo" ? (
                      <img
                        alt={label}
                        className="aspect-square w-full bg-slate-100 object-contain"
                        loading="lazy"
                        src={urls[media.id]}
                      />
                    ) : (
                      <video
                        aria-label={label}
                        className="aspect-video w-full bg-slate-950 object-contain"
                        controls
                        playsInline
                        preload="metadata"
                        src={urls[media.id]}
                      />
                    )}
                    <div className="space-y-2 p-3">
                      <label className="block text-xs font-medium text-slate-600">
                        Description accessible
                        <input
                          className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
                          onChange={(event) =>
                            setAltDrafts((current) => ({
                              ...current,
                              [media.id]: event.currentTarget.value,
                            }))
                          }
                          value={altDrafts[media.id] ?? ""}
                        />
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                          disabled={pending || (altDrafts[media.id] ?? "") === (media.alt ?? "")}
                          onClick={() => void saveAlt(media)}
                          type="button"
                        >
                          Enregistrer
                        </button>
                        {media.kind === "photo" && (
                          <button
                            aria-pressed={isCover}
                            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold disabled:opacity-50 ${
                              isCover
                                ? "border-amber-300 bg-amber-50 text-amber-800"
                                : "border-slate-200 text-slate-700 hover:bg-slate-50"
                            }`}
                            disabled={pending || isCover}
                            onClick={() => void chooseCover(media)}
                            type="button"
                          >
                            <Star aria-hidden className="h-3.5 w-3.5" />
                            {isCover ? "Couverture" : "Choisir en couverture"}
                          </button>
                        )}
                        <button
                          aria-label={`Supprimer ${label}`}
                          className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50"
                          disabled={pending}
                          onClick={() => void deleteMedia(media)}
                          type="button"
                        >
                          <Trash2 aria-hidden className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
