"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import { loadGsap, whenIdle } from "@/lib/gsap";
import { SharedElement } from "@/components/motion/page-transition";
import type { WorkItem } from "@/components/work/work-list";

/** Wide enough and tall enough for a card to sit stuck under the header. */
const STACK_QUERY = "(min-width: 768px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)";

/**
 * The lead projects as large cards, each led by a real screen of the product.
 *
 * From 768px wide the cards are sticky, so each one slides up over the last;
 * GSAP scrubs the covered card back (scale and a paper veil, both
 * composite-only) so the stack reads as depth rather than overlap. Narrower,
 * without JS or under reduced motion, they are a plain column of cards.
 */
export function FeaturedWork({ items }: { items: WorkItem[] }) {
  const rootRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !window.matchMedia(STACK_QUERY).matches) return;

    let revert: (() => void) | undefined;
    let cancelled = false;

    const cancelIdle = whenIdle(() => {
      loadGsap()
        .then(({ gsap, ScrollTrigger }) => {
          if (cancelled) return;
          const mm = gsap.matchMedia();
          mm.add(STACK_QUERY, () => {
            const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-card]"));
            cards.forEach((card, i) => {
              const next = cards[i + 1];
              if (!next) return;
              const scrub = {
                trigger: next,
                start: "top bottom",
                end: "top top+=120",
                scrub: true,
              };
              gsap.to(card.querySelector("[data-card-body]"), { scale: 0.92, ease: "none", scrollTrigger: scrub });
              gsap.to(card.querySelector("[data-card-veil]"), { opacity: 0.55, ease: "none", scrollTrigger: scrub });
            });
          });
          ScrollTrigger.refresh();
          revert = () => mm.revert();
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
    <ol ref={rootRef} className="feature-stack">
      {items.map((item) => (
        <li key={item.slug} data-card className="feature-card">
          <div data-card-body className="feature-body">
            <Link
              href={`/work/${item.slug}`}
              className="feature-link group grid gap-6 rounded-lg border border-line bg-surface p-4 md:grid-cols-12 md:gap-8 md:p-7"
            >
              <div className="flex flex-col md:col-span-5 md:py-2">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-h2">
                    <SharedElement name={`work-title-${item.slug}`}>
                      <span className="inline-block">{item.title}</span>
                    </SharedElement>
                  </h3>
                  <span className="label tabular">{item.year}</span>
                </div>
                {item.badge && (
                  <p className="mt-3 text-[length:var(--text-small)] font-medium">{item.badge}</p>
                )}
                <p className="mt-4 text-mute">{item.outcome}</p>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {item.tags.map((tag) => (
                    <li key={tag} className="tag">
                      {tag}
                    </li>
                  ))}
                </ul>
                <span className="link mt-6 self-start font-medium md:mt-auto md:pt-8">Read the case study</span>
              </div>

              <div
                className="feature-shot relative order-first md:order-none aspect-[16/10] overflow-hidden rounded-md border border-line bg-paper md:col-span-7"
                style={
                  {
                    viewTransitionName: `work-preview-${item.slug}`,
                    viewTransitionClass: "morph",
                  } as CSSProperties
                }
              >
                <Image
                  src={item.hero!}
                  alt={`${item.title}: ${item.outcome}`}
                  fill
                  sizes="(min-width: 1280px) 680px, (min-width: 768px) 56vw, 100vw"
                  className="object-cover object-top"
                />
              </div>
            </Link>
            <span data-card-veil aria-hidden="true" className="feature-veil" />
          </div>
        </li>
      ))}
    </ol>
  );
}
