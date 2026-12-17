import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, Trash2, Video } from "lucide-react";

import { getErrorMessage } from "@/lib/admin-content";
import {
  createPortfolioMediaPath,
  getPortfolioMediaMimeType,
  getPortfolioMediaLabel,
  listPortfolioMedia,
  MAX_PHOTO_SIZE,
  MAX_VIDEO_SIZE,
  PORTFOLIO_MEDIA_BUCKET,
  type PortfolioMediaItem,
  type PortfolioMediaKind,
  validatePortfolioMediaFile,
} from "@/lib/portfolio-media";
import { removeAdminFiles, uploadAdminFile } from "@/lib/admin-storage";

const kindSettings: Record<
  PortfolioMediaKind,
  {
    label: string;
    addLabel: string;
    accept: string;
    emptyMessage: string;
    icon: typeof ImagePlus;
    maxFileSize: number;
  }
> = {
  photos: {
    label: "Photographie",
    addLabel: "Ajouter une photo",
    accept: ".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif",
    emptyMessage: "Aucune photo ajoutée pour le moment.",
    icon: ImagePlus,
    maxFileSize: MAX_PHOTO_SIZE,
  },
  videos: {
    label: "Audiovisuel",
    addLabel: "Ajouter une vidéo",
    accept: ".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime",
    emptyMessage: "Aucune vidéo ajoutée pour le moment.",
    icon: Video,
    maxFileSize: MAX_VIDEO_SIZE,
  },
};

export function CreationsManager() {
  const [kind, setKind] = useState<PortfolioMediaKind>("photos");
  const [items, setItems] = useState<PortfolioMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [deletingPath, setDeletingPath] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const settings = kindSettings[kind];
  const AddIcon = settings.icon;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMessage("");

    void listPortfolioMedia(kind)
      .then((media) => {
        if (active) setItems(media);
      })
      .catch((error: unknown) => {
        console.error("Failed to load portfolio media.", error);
        if (active) setErrorMessage(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [kind]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setErrorMessage("");
    setSuccessMessage("");
    try {
      validatePortfolioMediaFile(file, kind);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      return;
    }

    setPending(true);
    setUploadProgress(0);
    try {
      const path = createPortfolioMediaPath(kind, file);
      const mimeType = getPortfolioMediaMimeType(file);
      await uploadAdminFile(
        PORTFOLIO_MEDIA_BUCKET,
        path,
        file,
        setUploadProgress,
        settings.maxFileSize,
        mimeType,
      );
      setSuccessMessage(kind === "photos" ? "Photo ajoutée." : "Vidéo ajoutée.");
      try {
        setItems(await listPortfolioMedia(kind));
      } catch (error) {
        console.error("Uploaded portfolio media but failed to refresh its gallery.", error);
        setErrorMessage(
          "Le fichier a bien été envoyé, mais la galerie n’a pas pu être actualisée. Rechargez la page.",
        );
      }
    } catch (error) {
      console.error("Failed to upload portfolio media.", error);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setPending(false);
      setUploadProgress(null);
    }
  }

  async function handleDelete(item: PortfolioMediaItem) {
    const label = getPortfolioMediaLabel(item.name);
    if (!window.confirm(`Supprimer « ${label} » ?`)) return;

    setDeletingPath(item.path);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await removeAdminFiles(PORTFOLIO_MEDIA_BUCKET, [item.path]);
      setItems((current) => current.filter((entry) => entry.path !== item.path));
      setSuccessMessage(kind === "photos" ? "Photo supprimée." : "Vidéo supprimée.");
    } catch (error) {
      console.error("Failed to delete portfolio media.", error);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setDeletingPath(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-100 p-1" aria-label="Type de création">
          {(Object.keys(kindSettings) as PortfolioMediaKind[]).map((value) => (
            <button
              aria-pressed={kind === value}
              className={`min-h-10 rounded-lg px-4 text-sm font-semibold transition ${
                kind === value
                  ? "bg-white text-[#1C398F] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              key={value}
              onClick={() => {
                setKind(value);
                setErrorMessage("");
                setSuccessMessage("");
              }}
              type="button"
            >
              {kindSettings[value].label}
            </button>
          ))}
        </div>
        <input
          accept={settings.accept}
          aria-label={`Sélectionner un fichier pour ${settings.label.toLocaleLowerCase()}`}
          className="sr-only"
          onChange={(event) => void handleFileChange(event)}
          ref={fileInputRef}
          type="file"
        />
        <button
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1C398F] px-4 text-sm font-semibold text-white transition hover:bg-[#172f76] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={pending || loading}
          onClick={() => fileInputRef.current?.click()}
          type="button"
        >
          <AddIcon aria-hidden className="h-4 w-4" />
          {settings.addLabel}
        </button>
      </div>

      <section
        aria-labelledby="creations-gallery-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900" id="creations-gallery-heading">
            {settings.label}
          </h2>
          <p className="text-sm text-slate-500">
            {items.length} élément{items.length === 1 ? "" : "s"}
          </p>
        </div>

        {uploadProgress !== null && (
          <div className="mt-4">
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
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
            role="alert"
          >
            {errorMessage}
          </p>
        )}
        {successMessage && (
          <p
            className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            role="status"
          >
            {successMessage}
          </p>
        )}

        {loading ? (
          <p className="mt-5 text-sm text-slate-500">Chargement…</p>
        ) : items.length ? (
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const label = getPortfolioMediaLabel(item.name);
              return (
                <li className="overflow-hidden rounded-xl border border-slate-200" key={item.path}>
                  {kind === "photos" ? (
                    <img
                      alt={label}
                      className="aspect-square w-full bg-slate-100 object-cover"
                      loading="lazy"
                      src={item.url}
                    />
                  ) : (
                    <video
                      aria-label={label}
                      className="aspect-video w-full bg-slate-950 object-contain"
                      controls
                      playsInline
                      preload="metadata"
                      src={item.url}
                    />
                  )}
                  <div className="flex items-center justify-between gap-3 p-3">
                    <p
                      className="min-w-0 truncate text-sm font-medium text-slate-700"
                      title={label}
                    >
                      {label}
                    </p>
                    <button
                      aria-label={`Supprimer ${label}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200 text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                      disabled={pending || deletingPath === item.path}
                      onClick={() => void handleDelete(item)}
                      type="button"
                    >
                      <Trash2 aria-hidden className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : !errorMessage ? (
          <p className="mt-5 rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-500">
            {settings.emptyMessage}
          </p>
        ) : null}
      </section>
    </div>
  );
}
