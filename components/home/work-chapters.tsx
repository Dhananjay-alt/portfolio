"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SharedElement } from "@/components/motion/page-transition";
import type { WorkItem } from "@/components/work/work-list";
import { FOCUS_EVENT, type FocusDetail } from "@/components/home/graph/graph-stage";

/**
 * Selected work as chapters down the left of the screen. Whichever entry
 * crosses the middle of the viewport is "current": it tells the graph to fly
 * to that project (FOCUS_EVENT) and the other entries recede.
 *
 * Without the graph (phones, no WebGL) the CSS keys off `html[data-graph]`
 * being absent: entries are ordinary stacked cards at full strength.
 */
export function WorkChapters({ items }: { items: WorkItem[] }) {
  const listRef = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const entries = Array.from(list.querySelectorAll<HTMLElement>("[data-slug]"));
    const send = (slug: string | null) => {
      setCurrent(slug);
      window.dispatchEvent(new CustomEvent<FocusDetail>(FOCUS_EVENT, { detail: { slug } }));
    };
    const io = new IntersectionObserver(
      (records) => {
        for (const r of records) if (r.isIntersecting) send((r.target as HTMLElement).dataset.slug ?? null);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    entries.forEach((el) => io.observe(el));
    // Leaving the list (either end) hands the graph back to the overview.
    const edge = new IntersectionObserver(([r]) => !r.isIntersecting && send(null), {
      rootMargin: "-50% 0px -50% 0px",
    });
    edge.observe(list);
    return () => {
      io.disconnect();
      edge.disconnect();
      window.dispatchEvent(new CustomEvent<FocusDetail>(FOCUS_EVENT, { detail: { slug: null } }));
    };
  }, []);

  return (
    <ol ref={listRef} className="work-chapters">
      {items.map((item) => (
        <li
          key={item.slug}
          data-slug={item.slug}
          data-current={current === item.slug ? "" : undefined}
          className="work-chapter"
        >
          <Link href={`/work/${item.slug}`} className="work-chapter-link group block">
            <p className="label flex flex-wrap gap-x-3">
              <span className="tabular">{item.year}</span>
              {item.badge && <span className="text-accent">{item.badge}</span>}
            </p>
            <h3 className="mt-3 text-h1">
              <SharedElement name={`work-title-${item.slug}`}>
                <span className="inline-block">{item.title}</span>
              </SharedElement>
            </h3>
            <p className="mt-4 text-lead text-mute">{item.outcome}</p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {item.tags.map((tag) => (
                <li key={tag} className="tag">
                  {tag}
                </li>
              ))}
            </ul>
            {item.hero && (
              <div
                className="work-chapter-shot relative mt-7 aspect-[16/10] overflow-hidden rounded-md border border-line bg-surface"
                style={
                  {
                    viewTransitionName: `work-preview-${item.slug}`,
                    viewTransitionClass: "morph",
                  } as CSSProperties
                }
              >
                <Image
                  src={item.hero}
                  alt={`${item.title}: ${item.outcome}`}
                  fill
                  sizes="(min-width: 900px) 40vw, 100vw"
                  className="object-cover object-top"
                />
              </div>
            )}
            <span className="link mt-6 inline-block font-medium">Read the case study</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
