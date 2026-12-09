"use client";

import { useEffect, useRef } from "react";
import { loadGsap, whenIdle } from "@/lib/gsap";
import { REDUCED_MOTION_QUERY } from "@/lib/motion";

/**
 * A statement that fills in word by word as it scrolls through the viewport,
 * scrubbed to the scrollbar (GSAP SplitText + ScrollTrigger). Each word goes
 * from a faint ghost to full strength; the closing words are in --accent.
 * Opacity rather than colour, so a theme toggle mid-scroll stays correct.
 *
 * The faint state is applied by JS, so without JS, if GSAP fails, or under
 * reduced motion the heading renders fully.
 */
export function ScrollFillHeading({
  id,
  className,
  lead,
  accent,
}: {
  id: string;
  className?: string;
  /** Text before the accented words. */
  lead: string;
  /** Closing words, coloured with --accent. */
  accent: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia(REDUCED_MOTION_QUERY).matches) return;

    let revert: (() => void) | undefined;
    let cancelled = false;

    const cancelIdle = whenIdle(() => {
      loadGsap()
        .then(({ gsap, SplitText }) => {
          if (cancelled) return;
          const ctx = gsap.context(() => {
            const split = SplitText.create(el, { type: "words", wordsClass: "fill-word" });
            gsap.fromTo(
              split.words,
              { opacity: 0.16 },
              {
                opacity: 1,
                ease: "none",
                stagger: 0.5,
                scrollTrigger: {
                  trigger: el,
                  start: "top 85%",
                  end: "bottom 40%",
                  scrub: 0.6,
                },
              },
            );
          }, el);
          revert = () => ctx.revert();
        })
        .catch(() => {});
    });

    return () => {
      cancelled = true;
      cancelIdle();
      revert?.();
    };
  }, []);

  return (
    <h2 ref={ref} id={id} className={className}>
      {lead} <span data-accent className="text-accent">{accent}</span>
    </h2>
  );
}
