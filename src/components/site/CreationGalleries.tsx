import { useEffect, useState } from "react";
import {
  getPortfolioMediaLabel,
  listPortfolioMedia,
  type PortfolioMediaItem,
} from "@/lib/portfolio-media";

export function CreationGalleries() {
  const [photos, setPhotos] = useState<PortfolioMediaItem[]>([]);
  const [videos, setVideos] = useState<PortfolioMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.all([listPortfolioMedia("photos"), listPortfolioMedia("videos")])
      .then(([loadedPhotos, loadedVideos]) => {
        if (!active) return;
        setPhotos(loadedPhotos);
        setVideos(loadedVideos);
      })
      .catch((error: unknown) => {
        console.error("Failed to load the public creation galleries.", error);
        if (active) {
          setErrorMessage("Les galeries de créations ne sont pas disponibles pour le moment.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mt-16 border-t border-white/20 pt-10">
      <h3 className="text-2xl font-bold text-white md:text-3xl">Mes créations</h3>
      <div className="mt-8 space-y-12">
        <section aria-labelledby="portfolio-photos-heading">
          <h4 className="text-xl font-semibold text-white" id="portfolio-photos-heading">
            Photographie
          </h4>
          {errorMessage ? (
            <p className="mt-4 text-sm text-white/75" role="alert">
              {errorMessage}
            </p>
          ) : loading ? (
            <p className="mt-4 text-sm text-white/75">Chargement…</p>
          ) : photos.length ? (
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((photo) => (
                <li
                  className="overflow-hidden rounded-2xl border border-white/20 bg-white/5"
                  key={photo.path}
                >
                  <img
                    alt={getPortfolioMediaLabel(photo.name)}
                    className="aspect-square w-full object-cover"
                    loading="lazy"
                    src={photo.url}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-white/75">Aucune photo publiée pour le moment.</p>
          )}
        </section>

        <section aria-labelledby="portfolio-videos-heading">
          <h4 className="text-xl font-semibold text-white" id="portfolio-videos-heading">
            Audiovisuel
          </h4>
          {errorMessage ? (
            <p className="mt-4 text-sm text-white/75" role="alert">
              {errorMessage}
            </p>
          ) : loading ? (
            <p className="mt-4 text-sm text-white/75">Chargement…</p>
          ) : videos.length ? (
            <ul className="mt-5 grid gap-6 sm:grid-cols-2">
              {videos.map((video) => (
                <li
                  className="overflow-hidden rounded-2xl border border-white/20 bg-white/5"
                  key={video.path}
                >
                  <video
                    aria-label={getPortfolioMediaLabel(video.name)}
                    className="aspect-video w-full bg-black"
                    controls
                    playsInline
                    preload="metadata"
                    src={video.url}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-white/75">Aucune vidéo publiée pour le moment.</p>
          )}
        </section>
      </div>
    </div>
  );
}
