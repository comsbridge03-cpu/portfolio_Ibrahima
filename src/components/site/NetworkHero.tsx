import { useState } from "react";
import { usePortfolioContent } from "@/lib/portfolio-content-context";

// Motif « réseau de nœuds » inspiré de la référence : le portrait (ou les initiales)
// au centre, relié à chaque domaine de compétence.
export function NetworkHero() {
  const { competences, profil } = usePortfolioContent();
  const [activeNode, setActiveNode] = useState<number | null>(null);
  const n = competences.length;
  const nodes = competences.map((c, i) => {
    const angle = (i / n) * 360;
    const radians = ((angle - 90) * Math.PI) / 180;
    return {
      label: c.categorie,
      x: 50 + Math.cos(radians) * 40,
      y: 50 + Math.sin(radians) * 40,
      labelX: 50 + Math.cos(radians) * 34,
      labelY: 50 + Math.sin(radians) * 34,
      topDelay: `${(32 * ((360 - angle) % 360)) / 360}s`,
    };
  });
  return (
    <div className="network-hero relative mx-auto aspect-square w-full max-w-[440px]">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
        <circle
          cx="50"
          cy="50"
          r="40"
          fill="none"
          className="network-ring stroke-border"
          strokeWidth="0.3"
          strokeDasharray="1 1.5"
        />
        {nodes.map((p, i) => (
          <g key={p.label} className={activeNode === i ? "network-node is-active" : "network-node"}>
            <line
              x1="50"
              y1="50"
              x2={p.x}
              y2={p.y}
              pathLength="1"
              className="network-link stroke-muted-foreground/40"
              strokeWidth="0.3"
              style={{ animationDelay: `${0.55 + i * 0.16}s` }}
            />
            <circle
              cx={p.x}
              cy={p.y}
              r="2.2"
              className="fill-card stroke-foreground"
              strokeWidth="0.4"
            />
            <circle
              cx={p.x}
              cy={p.y}
              r="0.9"
              className="node-pulse fill-highlight"
              style={{ animationDelay: `${i * 0.18}s` }}
            />
          </g>
        ))}
      </svg>
      {nodes.map((p, i) => (
        <div
          key={p.label}
          className={activeNode === i ? "network-skill-orbit is-active" : "network-skill-orbit"}
        >
          <span
            className="network-skill-position absolute -translate-x-1/2 -translate-y-1/2 text-center"
            style={{ left: `${p.labelX}%`, top: `${p.labelY}%` }}
          >
            <span className="network-skill-counter">
              <button
                type="button"
                className={`network-skill ${activeNode === i ? "is-active" : ""}`}
                style={{ animationDelay: p.topDelay }}
                onPointerEnter={(event) => {
                  if (event.pointerType !== "touch") setActiveNode(i);
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType !== "touch") setActiveNode(null);
                }}
                onFocus={() => setActiveNode(i)}
                onBlur={() => setActiveNode(null)}
                onClick={() => setActiveNode((current) => (current === i ? null : i))}
              >
                {p.label === "Gestion des réseaux sociaux" ? (
                  <span className="network-skill-community">
                    <span>Gestion des</span>
                    <span>réseaux sociaux</span>
                  </span>
                ) : (
                  p.label
                )}
              </button>
            </span>
          </span>
        </div>
      ))}
      <div className="network-center absolute left-1/2 top-1/2 w-[42%] -translate-x-1/2 -translate-y-1/2">
        <div
          className="aspect-square overflow-hidden border border-border bg-primary shadow-card-hover"
          style={{ borderRadius: "50%" }}
        >
          {profil.photoUrl ? (
            <img
              src={profil.photoUrl}
              alt={profil.photoAlt}
              className="h-full w-full object-cover object-center"
              fetchPriority="high"
            />
          ) : (
            <div
              role="img"
              aria-label={profil.photoAlt}
              className="flex h-full w-full items-center justify-center font-heading text-5xl font-bold text-primary-foreground"
            >
              {profil.initiales}
            </div>
          )}
        </div>
        <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-highlight px-3 py-1 text-xs font-semibold text-on-accent shadow-card">
          {profil.titre}
        </span>
      </div>
    </div>
  );
}
