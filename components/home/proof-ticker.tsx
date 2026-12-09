"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { loadGsap } from "@/lib/gsap";
import { REDUCED_MOTION_QUERY } from "@/lib/motion";

export type Proof = { text: string; href: string };

const HOLD_MS = 3600;
const SCRAMBLE_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";

/**
 * One line of proof that re-types itself through each fact in turn
 * (ScrambleText), with a hairline beneath that fills while it holds.
 *
 * The line is always a single link to wherever the fact is shown. The rail's
 * CSS animation is the clock: when it ends, the next fact types in. Hover and
 * focus pause the rail (globals.css), which pauses the rotation with it. Server render, no JS
 * and reduced motion all show the first fact, still.
 */
export function ProofTicker({ items }: { items: Proof[] }) {
  const [index, setIndex] = useState(0);
  const [cycling, setCycling] = useState(false);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (items.length < 2 || window.matchMedia(REDUCED_MOTION_QUERY).matches) return;
    const start = setTimeout(() => setCycling(true), 1400);
    return () => clearTimeout(start);
  }, [items.length]);

  useEffect(() => {
    const el = textRef.current;
    if (!cycling || !el) return;
    let tween: { kill: () => void } | undefined;
    loadGsap()
      .then(({ gsap }) => {
        tween = gsap.to(el, {
          duration: 0.8,
          ease: "none",
          scrambleText: { text: items[index].text, chars: SCRAMBLE_CHARS, speed: 0.7, revealDelay: 0.2 },
        });
      })
      .catch(() => {
        el.textContent = items[index].text;
      });
    return () => tween?.kill();
  }, [cycling, index, items]);

  const item = items[index];

  return (
    <div className="proof-ticker" data-cycling={cycling ? "" : undefined}>
      <Link
        href={item.href}
        className="tap proof-link"
        aria-label={item.text}
      >
        <span ref={textRef}>{items[0].text}</span>
      </Link>
      {cycling && (
        <span aria-hidden="true" className="proof-rail">
          <span
            key={index}
            className="proof-fill"
            style={{ animationDuration: `${HOLD_MS}ms` }}
            onAnimationEnd={() => setIndex((i) => (i + 1) % items.length)}
          />
        </span>
      )}
    </div>
  );
}
