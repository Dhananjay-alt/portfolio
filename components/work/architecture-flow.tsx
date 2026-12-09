"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/use-media-query";

type Layer = { layer: string; detail: string };

const STEP_MS = 1800;

/**
 * A case study's architecture as a path a request travels down: the rail
 * fills from one layer to the next and each layer lights as it is reached.
 *
 * The active segment's CSS animation is the clock (as in ProofTicker): when
 * it ends, the next layer takes over, and after the last one the path starts
 * again. It only runs while on screen; hover, focus and the Pause button
 * hold it, and choosing a layer stops on that layer. Every detail stays
 * readable throughout, so the motion emphasises and never hides. Server
 * render, no JS and reduced motion show the plain list.
 */
export function ArchitectureFlow({ steps }: { steps: Layer[] }) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting) setStarted(true);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  const live = started && !reduced;
  const held = paused || !visible;

  return (
    <figure
      ref={ref}
      className="arch-flow mt-12"
      data-live={live ? "" : undefined}
      data-held={held ? "" : undefined}
    >
      <figcaption className="label flex items-center justify-between gap-4">
        <span>Path through the system</span>
        {live && (
          <button
            type="button"
            className="tap label text-ink"
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? "Play" : "Pause"}
          </button>
        )}
      </figcaption>

      <ol className="mt-6">
        {steps.map((step, idx) => {
          const reached = live && idx <= active;
          const current = live && idx === active;
          const last = idx === steps.length - 1;
          return (
            <li
              key={step.layer}
              className="arch-step grid grid-cols-[20px_minmax(0,1fr)] gap-x-5"
              data-reached={reached ? "" : undefined}
              data-current={current ? "" : undefined}
            >
              <span aria-hidden="true" className="relative flex flex-col items-center">
                <span className="arch-node" />
                <span className={`arch-rail ${last ? "arch-rail--end" : ""}`}>
                  {live && idx < active && <span className="arch-fill arch-fill--done" />}
                  {current && (
                    <span
                      key={`${active}`}
                      className="arch-fill arch-fill--run"
                      style={{ animationDuration: `${STEP_MS}ms` }}
                      onAnimationEnd={() => setActive((a) => (a + 1) % steps.length)}
                    />
                  )}
                </span>
              </span>

              <div className={last ? "pb-1" : "pb-8"}>
                <h3 className="text-h3">
                  {live ? (
                    <button
                      type="button"
                      aria-current={current ? "step" : undefined}
                      className="tap arch-layer text-left"
                      onClick={() => {
                        setActive(idx);
                        setPaused(true);
                      }}
                    >
                      {step.layer}
                    </button>
                  ) : (
                    step.layer
                  )}
                </h3>
                <p className="arch-detail mt-2">{step.detail}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
