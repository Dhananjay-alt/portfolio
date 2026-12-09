"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { loadGsap, whenIdle } from "@/lib/gsap";
import { FINE_POINTER_QUERY, REDUCED_MOTION_QUERY } from "@/lib/motion";

export type Capability = {
  title: string;
  body: string;
  stack: string;
  href: string;
  proof: string;
  /** CSS custom property holding this discipline's hue. */
  hue: string;
};

const SCRAMBLE_CHARS = "abcdefghijklmnopqrstuvwxyz";

/**
 * The five disciplines as a ruled list. Each row owns a hue, after GSAP's
 * colour-coded tools. With a mouse, entering a row re-types its title through
 * a short scramble; the hue and hairline (CSS) follow hover and keyboard focus.
 *
 * The scrambled text is aria-hidden; the real title sits beside it for
 * assistive tech, so nothing is ever read mid-scramble.
 */
export function CapabilityList({ items }: { items: Capability[] }) {
  const enabled = useRef(false);
  const running = useRef(new WeakSet<Element>());

  useEffect(() => {
    if (!window.matchMedia(FINE_POINTER_QUERY).matches) return;
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return;
    enabled.current = true;
    // Warm the chunk while idle so the first hover isn't waiting on it.
    return whenIdle(() => void loadGsap().catch(() => {}));
  }, []);

  function scramble(e: PointerEvent<HTMLLIElement>, title: string) {
    if (!enabled.current || e.pointerType !== "mouse") return;
    const target = e.currentTarget.querySelector("[data-scramble]");
    if (!target || running.current.has(target)) return;
    running.current.add(target);
    loadGsap()
      .then(({ gsap }) => {
        gsap.to(target, {
          duration: 0.6,
          ease: "none",
          scrambleText: { text: title, chars: SCRAMBLE_CHARS, revealDelay: 0.15, speed: 0.6 },
          onComplete: () => running.current.delete(target),
        });
      })
      .catch(() => running.current.delete(target));
  }

  return (
    <ul className="mt-[clamp(40px,6vw,80px)] border-b border-line">
      {items.map((item) => (
        <li
          key={item.title}
          onPointerEnter={(e) => scramble(e, item.title)}
          style={{ "--row-hue": `var(${item.hue})` } as CSSProperties}
          className="cap-row grid-12 items-baseline gap-y-3 border-t border-line py-7"
        >
          <h3 className="cap-title text-h3 md:col-span-5">
            <span className="sr-only">{item.title}</span>
            <span aria-hidden="true" data-scramble>
              {item.title}
            </span>
          </h3>
          <p className="md:col-span-4">{item.body}</p>
          <div className="md:col-span-3 md:text-right">
            <p className="label !normal-case !tracking-normal">{item.stack}</p>
            <Link href={item.href} className="tap link mt-3 text-[length:var(--text-small)]">
              {item.proof}
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
