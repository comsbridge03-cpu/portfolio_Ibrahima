import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

export function Section({
  id,
  eyebrow,
  title,
  intro,
  children,
  muted,
  compact,
  titleFrame,
  royal,
}: {
  id: string;
  eyebrow: string;
  title: string;
  intro?: string;
  children: ReactNode;
  muted?: boolean;
  compact?: boolean;
  titleFrame?: boolean;
  royal?: boolean;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titre`}
      className={`scroll-mt-20 py-12 md:py-16 lg:py-24 ${royal ? "border-y border-white/20 bg-footer-background text-white" : muted ? "bg-card border-y border-border" : ""}`}
    >
      <div className="mx-auto max-w-[1152px] px-4 md:px-8 lg:px-12">
        <Reveal>
          <p
            className={`mb-3 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-widest ${royal ? "text-white/80" : "text-secondary"}`}
          >
            <span aria-hidden className={`h-px w-8 ${royal ? "bg-white/60" : "bg-secondary"}`} />{" "}
            {eyebrow}
          </p>
          <h2 id={`${id}-titre`} className="text-[28px] font-bold md:text-4xl">
            {titleFrame ? (
              <span className="inline-flex items-center justify-center rounded-lg border border-white/25 bg-footer-background px-4 py-2 text-center text-white">
                {title}
              </span>
            ) : (
              title
            )}
          </h2>
          {intro && (
            <p
              className={`mt-3 max-w-[70ch] text-base md:text-lg ${royal ? "text-white/80" : "text-muted-foreground"}`}
            >
              {intro}
            </p>
          )}
        </Reveal>
        <div className={compact ? "mt-6 md:mt-8" : "mt-8 md:mt-12"}>{children}</div>
      </div>
    </section>
  );
}
