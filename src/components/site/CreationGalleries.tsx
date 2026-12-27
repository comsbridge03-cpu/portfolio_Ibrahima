import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type TouchEvent,
} from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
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
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const photoGridRef = useRef<HTMLUListElement>(null);
  const lightboxStageRef = useRef<HTMLDivElement>(null);
  const lightboxImageRef = useRef<HTMLImageElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const panStartRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    panX: number;
    panY: number;
  } | null>(null);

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

  useEffect(() => {
    const grid = photoGridRef.current;
    if (!grid) return;

    const items = Array.from(grid.querySelectorAll(".creation-gallery-item"));
    if (!("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          currentObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [photos]);

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    touchStartRef.current = null;
    panStartRef.current = null;
    setIsPanning(false);
  }, [selectedIndex]);

  const selectedPhoto = selectedIndex === null ? null : photos[selectedIndex];
  const visiblePhotos = showAllPhotos ? photos : photos.slice(0, 6);

  const changeZoom = (nextZoom: number) => {
    setZoom(Math.min(3, Math.max(1, nextZoom)));
    setPan({ x: 0, y: 0 });
  };

  const navigatePhoto = (direction: -1 | 1) => {
    if (photos.length < 2) return;
    setSelectedIndex((current) =>
      current === null ? current : (current + direction + photos.length) % photos.length,
    );
  };

  const handleLightboxKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      navigatePhoto(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      navigatePhoto(1);
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      changeZoom(zoom + 0.25);
    } else if (event.key === "-") {
      event.preventDefault();
      changeZoom(zoom - 0.25);
    }
  };

  const handlePanStart = (event: PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1 || event.button !== 0 || event.target !== lightboxImageRef.current) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsPanning(true);
    panStartRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePanMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = panStartRef.current;
    const image = lightboxImageRef.current;
    const stage = lightboxStageRef.current;
    if (!start || !image || !stage || start.pointerId !== event.pointerId) return;

    const stageStyle = window.getComputedStyle(stage);
    const contentWidth =
      stage.clientWidth - parseFloat(stageStyle.paddingLeft) - parseFloat(stageStyle.paddingRight);
    const contentHeight =
      stage.clientHeight - parseFloat(stageStyle.paddingTop) - parseFloat(stageStyle.paddingBottom);
    const maxX = Math.max(0, (image.offsetWidth * zoom - contentWidth) / 2);
    const maxY = Math.max(0, (image.offsetHeight * zoom - contentHeight) / 2);
    setPan({
      x: Math.max(-maxX, Math.min(maxX, start.panX + event.clientX - start.x)),
      y: Math.max(-maxY, Math.min(maxY, start.panY + event.clientY - start.y)),
    });
  };

  const handlePanEnd = () => {
    panStartRef.current = null;
    setIsPanning(false);
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (event.touches.length !== 1 || !touch) {
      touchStartRef.current = null;
      return;
    }
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = event.changedTouches[0];
    if (!start || zoom !== 1 || event.changedTouches.length !== 1 || !touch) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;
    navigatePhoto(deltaX < 0 ? 1 : -1);
  };

  return (
    <div className="mt-16 border-t border-white/20 pt-10">
      <h3 className="text-2xl font-bold text-white md:text-3xl">Mes créations</h3>
      <div className="mt-8 space-y-12">
        <section aria-labelledby="portfolio-design-heading">
          <h4 className="text-xl font-semibold text-white" id="portfolio-design-heading">
            Design
          </h4>
          {errorMessage ? (
            <p className="mt-4 text-sm text-white/75" role="alert">
              {errorMessage}
            </p>
          ) : loading ? (
            <p className="mt-4 text-sm text-white/75">Chargement…</p>
          ) : photos.length ? (
            <ul
              className="creation-gallery-grid mt-5 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
              ref={photoGridRef}
            >
              {visiblePhotos.map((photo, index) => (
                <li
                  className="creation-gallery-item min-w-0 self-start"
                  key={photo.path}
                  style={{ animationDelay: `${Math.min(index, 6) * 70}ms` }}
                >
                  <button
                    aria-label={`Ouvrir la photo ${index + 1} en grand format`}
                    className="creation-artwork block w-full overflow-hidden rounded-2xl border border-white/20 bg-white/[0.04] shadow-lg shadow-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                    onClick={() => setSelectedIndex(index)}
                    type="button"
                  >
                    <span className="creation-artwork-frame block overflow-hidden">
                      <img
                        alt=""
                        className="creation-artwork-image block h-auto w-full object-contain"
                        decoding="async"
                        loading="lazy"
                        src={photo.url}
                      />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-white/75">Aucune photo publiée pour le moment.</p>
          )}
          {!loading && !errorMessage && photos.length > 6 && (
            <button
              aria-expanded={showAllPhotos}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/25 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              onClick={() => setShowAllPhotos((show) => !show)}
              type="button"
            >
              {showAllPhotos ? "Réduire la galerie" : `Voir les ${photos.length} créations`}
              <ChevronRight
                aria-hidden
                className={`size-4 transition-transform ${showAllPhotos ? "-rotate-90" : "rotate-90"}`}
              />
            </button>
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

      <Dialog
        onOpenChange={(open) => {
          if (!open) setSelectedIndex(null);
        }}
        open={selectedPhoto !== null}
      >
        <DialogContent
          className="creation-lightbox flex h-[calc(100dvh-1rem)] max-h-none w-[calc(100vw-1rem)] max-w-none flex-col gap-0 overflow-hidden rounded-xl border border-white/10 bg-[#08090d]/95 p-0 text-white shadow-2xl shadow-black/50 sm:rounded-xl"
          onKeyDown={handleLightboxKeyDown}
        >
          {selectedPhoto && (
            <>
              <DialogTitle className="sr-only">Aperçu des photos</DialogTitle>
              <DialogDescription className="sr-only">
                Utilisez les flèches du clavier ou balayez pour parcourir la galerie.
              </DialogDescription>

              <div
                aria-label="Navigation de la galerie"
                className="creation-lightbox-stage relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black/35 px-3 py-2 sm:px-8"
                onTouchCancel={() => {
                  touchStartRef.current = null;
                }}
                onTouchEnd={handleTouchEnd}
                onTouchStart={handleTouchStart}
                onPointerCancel={handlePanEnd}
                onPointerDown={handlePanStart}
                onPointerMove={handlePanMove}
                onPointerUp={handlePanEnd}
                role="group"
                ref={lightboxStageRef}
              >
                {photos.length > 1 && (
                  <>
                    <button
                      aria-label="Création précédente"
                      className="creation-lightbox-nav left-2 sm:left-5"
                      onClick={() => navigatePhoto(-1)}
                      type="button"
                    >
                      <ChevronLeft aria-hidden className="size-5 sm:size-6" />
                    </button>
                    <button
                      aria-label="Création suivante"
                      className="creation-lightbox-nav right-2 sm:right-5"
                      onClick={() => navigatePhoto(1)}
                      type="button"
                    >
                      <ChevronRight aria-hidden className="size-5 sm:size-6" />
                    </button>
                  </>
                )}
                <img
                  alt={`Photo ${selectedIndex! + 1}`}
                  className={`creation-lightbox-image max-h-full max-w-full select-none object-contain ${zoom > 1 ? "cursor-grab" : ""} ${isPanning ? "is-panning cursor-grabbing" : ""}`}
                  draggable={false}
                  key={selectedPhoto.path}
                  ref={lightboxImageRef}
                  src={selectedPhoto.url}
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                    touchAction: zoom > 1 ? "none" : "pan-y",
                  }}
                />
              </div>

              <div
                aria-label="Commandes de zoom"
                className="flex shrink-0 items-center justify-center gap-2 px-4 py-3 sm:py-4"
                role="group"
              >
                <button
                  aria-label="Réduire le zoom"
                  className="creation-lightbox-control"
                  disabled={zoom <= 1}
                  onClick={() => changeZoom(zoom - 0.25)}
                  type="button"
                >
                  <ZoomOut aria-hidden className="size-4" />
                </button>
                <span aria-live="polite" className="sr-only">
                  {Math.round(zoom * 100)} %
                </span>
                <button
                  aria-label="Agrandir le zoom"
                  className="creation-lightbox-control"
                  disabled={zoom >= 3}
                  onClick={() => changeZoom(zoom + 0.25)}
                  type="button"
                >
                  <ZoomIn aria-hidden className="size-4" />
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
