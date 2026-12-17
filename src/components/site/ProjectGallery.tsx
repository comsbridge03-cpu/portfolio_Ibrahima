import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getProjectMediaLabel, getProjectMediaUrl } from "@/lib/portfolio-media";
import type { Project, ProjectMedia } from "@/lib/portfolio-schema";

const emptyGallery: ProjectMedia[] = [];

interface LoadedProjectMedia {
  media: ProjectMedia;
  url: string;
}

export function ProjectCoverImage({
  project,
  className,
  loading = "lazy",
}: {
  project: Project;
  className: string;
  loading?: "eager" | "lazy";
}) {
  const cover = (project.gallery ?? emptyGallery).find(
    (media) => media.id === project.coverMediaId && media.kind === "photo",
  );
  const coverMediaPath = cover?.path;
  const [signedUrl, setSignedUrl] = useState<string>();

  useEffect(() => {
    let active = true;
    setSignedUrl(undefined);
    if (!coverMediaPath) return;

    void getProjectMediaUrl(coverMediaPath)
      .then((url) => {
        if (active) setSignedUrl(url);
      })
      .catch((error: unknown) => {
        console.error("Failed to load the public project cover.", error);
        if (active) setSignedUrl("");
      });

    return () => {
      active = false;
    };
  }, [coverMediaPath]);

  if (!cover) return null;
  const src = signedUrl || project.imageUrl;
  if (!src) {
    return (
      <div
        aria-label={`Chargement de la couverture de ${project.titre}`}
        className={`${className} animate-pulse bg-muted`}
        role="img"
      />
    );
  }

  return (
    <img
      alt={cover.alt?.trim() || project.imageAlt || project.titre}
      className={className}
      loading={loading}
      src={src}
    />
  );
}

export function ProjectGallery({ project }: { project: Project }) {
  const gallery = project.gallery ?? emptyGallery;
  const [loadedMedia, setLoadedMedia] = useState<LoadedProjectMedia[]>([]);
  const [loading, setLoading] = useState(gallery.length > 0);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState<LoadedProjectMedia | null>(null);

  useEffect(() => {
    let active = true;
    setLoadedMedia([]);
    setLoading(gallery.length > 0);
    setErrorMessage("");
    if (gallery.length === 0) return;

    void Promise.allSettled(
      gallery.map(async (media) => ({ media, url: await getProjectMediaUrl(media.path) })),
    ).then((results) => {
      if (!active) return;
      const loaded: LoadedProjectMedia[] = [];
      let failed = false;
      for (const result of results) {
        if (result.status === "fulfilled") {
          loaded.push(result.value);
        } else {
          failed = true;
          console.error("Failed to load a public project media item.", result.reason);
        }
      }
      setLoadedMedia(loaded);
      if (failed) {
        setErrorMessage("Certains médias de cette galerie ne sont pas accessibles pour le moment.");
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [gallery, project.slug]);

  if (gallery.length === 0) return null;

  const photos = loadedMedia.filter(({ media }) => media.kind === "photo");
  const videos = loadedMedia.filter(({ media }) => media.kind === "video");

  return (
    <section
      aria-labelledby={`project-gallery-${project.slug}`}
      className="mt-14 border-t border-border pt-10"
    >
      <h2 className="text-2xl font-bold md:text-3xl" id={`project-gallery-${project.slug}`}>
        Galerie du projet
      </h2>
      {loading && <p className="mt-4 text-sm text-muted-foreground">Chargement des médias…</p>}
      {errorMessage && (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          {errorMessage}
        </p>
      )}
      {!loading && photos.length > 0 && (
        <div className="mt-8">
          <h3 className="text-lg font-semibold">Photos</h3>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((item) => {
              const label = getProjectMediaLabel(item.media);
              return (
                <li
                  className="overflow-hidden rounded-2xl border border-border"
                  key={item.media.id}
                >
                  <button
                    aria-label={`Agrandir ${label}`}
                    className="block w-full cursor-zoom-in bg-[var(--bg-alt)]"
                    onClick={() => setSelectedPhoto(item)}
                    type="button"
                  >
                    <img
                      alt={label}
                      className="aspect-square w-full object-contain"
                      loading="lazy"
                      src={item.url}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {!loading && videos.length > 0 && (
        <div className="mt-8">
          <h3 className="text-lg font-semibold">Vidéos</h3>
          <ul className="mt-4 grid gap-6 sm:grid-cols-2">
            {videos.map((item) => (
              <li
                className="overflow-hidden rounded-2xl border border-border bg-black"
                key={item.media.id}
              >
                <video
                  aria-label={getProjectMediaLabel(item.media)}
                  className="aspect-video w-full"
                  controls
                  playsInline
                  preload="metadata"
                  src={item.url}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
      {!loading && loadedMedia.length === 0 && !errorMessage && (
        <p className="mt-4 text-sm text-muted-foreground">Aucun média disponible pour le moment.</p>
      )}

      <Dialog
        onOpenChange={(open) => {
          if (!open) setSelectedPhoto(null);
        }}
        open={selectedPhoto !== null}
      >
        <DialogContent className="max-h-[90vh] max-w-5xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedPhoto ? getProjectMediaLabel(selectedPhoto.media) : "Photo"}
            </DialogTitle>
            <DialogDescription>Photo du projet {project.titre}</DialogDescription>
          </DialogHeader>
          {selectedPhoto && (
            <img
              alt={getProjectMediaLabel(selectedPhoto.media)}
              className="mx-auto max-h-[72vh] w-auto max-w-full rounded-xl object-contain"
              src={selectedPhoto.url}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
