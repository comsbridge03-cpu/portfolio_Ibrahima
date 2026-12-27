import { useEffect, useState } from "react";
import { usePortfolioContent } from "@/lib/portfolio-content-context";

// Rail de progression vertical, inspiré de la référence : un point par section.
export function SectionRail() {
  const { sections } = usePortfolioContent();
  const [active, setActive] = useState<string>("");
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [sections]);
  return (
    <nav
      aria-label="Progression dans la page"
      className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 xl:block"
    >
      <ol className="flex flex-col items-end gap-1 rounded-full border border-border bg-card/90 px-2 py-3 shadow-card backdrop-blur-md">
        {sections.map((s) => {
          const on = active === s.id;
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={on ? "true" : undefined}
                className="group flex h-8 items-center gap-2 px-1"
              >
                <span
                  className={`text-xs font-medium transition-opacity ${on ? "opacity-100" : "sr-only"}`}
                >
                  {s.label}
                </span>
                <span
                  aria-hidden
                  className={`block rounded-full transition-all ${on ? "h-5 w-1.5 bg-foreground" : "h-1.5 w-1.5 bg-muted-foreground/50 group-hover:bg-foreground"}`}
                />
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
