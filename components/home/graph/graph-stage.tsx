"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { WorkGraph } from "@/lib/work-graph";
import type { Palette, SceneApi } from "./scene";

/** Desktop-class screens get the full graph; smaller ones a compact hero-only version. */
export const GRAPH_QUERY = "(min-width: 900px) and (min-height: 600px)";

export const FOCUS_EVENT = "graph:focus";
export type FocusDetail = { slug: string | null };

const MAX_LABELS = 16;

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim() || "#888";
  return {
    ink: v("--ink"),
    field: v("--field"),
    accent: v("--accent"),
    paper: v("--paper"),
    dark: document.documentElement.classList.contains("dark"),
  };
}

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

/**
 * The fixed stage behind the hero and Selected work: the three.js work graph
 * plus an HTML label layer (crisp, selectable type rather than text in WebGL).
 *
 * - Hero: the graph turns slowly at half strength behind the name; the
 *   cursor tilts it, and hovering a project bead names it (click opens it).
 * - Selected work: each entry broadcasts FOCUS_EVENT as it reaches the middle
 *   of the screen; the camera eases to that project, its edges and tools
 *   light in the accent and the tools are labelled.
 * - Past the work section the stage fades out and stops rendering.
 *
 * Under 900px it runs compact (hero only, see `compact`). Not mounted, and
 * the dot field shown instead, without WebGL2 or with Save-Data on.
 */
export function GraphStage({ graph, slugs }: { graph: WorkGraph; slugs: string[] }) {
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const layer = labelsRef.current;
    if (!wrap || !canvas || !layer) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData || !webglOk()) return;

    // Phones and small windows: the graph sits behind the hero only, centred and
    // further back, with no labels or picking; a sideways swipe spins it.
    const compact = !window.matchMedia(GRAPH_QUERY).matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let api: SceneApi | null = null;
    let disposed = false;
    let focus: number | null = null;
    let hover: number | null = null;
    let onStage = true;

    const pool = Array.from({ length: MAX_LABELS }, () => {
      const el = document.createElement("span");
      el.className = "graph-label";
      layer.appendChild(el);
      return el;
    });

    const widths = new WeakMap<HTMLElement, number>();
    const work = () => document.getElementById("work");

    function placeLabels() {
      if (!api) return;
      const items: { label: string; x: number; y: number; z: number; lead?: boolean }[] = [];
      const active = focus ?? hover;
      if (active !== null) {
        const p = api.screen(active);
        items.push({ label: graph.nodes.find((n) => n.id === slugs[active])?.label ?? "", ...p, lead: true });
        if (focus !== null) items.push(...api.toolsOf(active));
      }
      pool.forEach((el, i) => {
        const it = items[i];
        if (!it || it.z > 1) {
          el.style.opacity = "0";
          return;
        }
        if (el.textContent !== it.label) {
          el.textContent = it.label;
          el.toggleAttribute("data-lead", !!it.lead);
          widths.set(el, el.offsetWidth + 24); // measured once per label, not per frame
        }
        el.style.opacity = "1";
        // Keep labels on screen: one near the right edge flips to the left of its node.
        const w = widths.get(el) ?? 0;
        const x = it.x + w > layer!.clientWidth - 8 ? it.x - w : it.x;
        el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(it.y)}px, 0)`;
      });
    }

    function measure() {
      api?.resize(wrap!.clientWidth, wrap!.clientHeight);
    }

    function onScroll() {
      if (compact) {
        // Fade out as the hero leaves; the work list below is plain cards.
        const hero = document.querySelector(".hero-stage");
        if (!hero) return;
        const vh = window.innerHeight;
        const bottom = hero.getBoundingClientRect().bottom;
        const out = Math.min(Math.max((bottom - vh * 0.15) / (vh * 0.45), 0), 1);
        wrap!.style.opacity = String(out);
        const nowOn = out > 0.01;
        if (nowOn !== onStage) {
          onStage = nowOn;
          api?.setRunning(onStage && !document.hidden);
        }
        return;
      }
      const w = work();
      if (!w) return;
      const vh = window.innerHeight;
      const r = w.getBoundingClientRect();
      // Full strength once the work section owns the screen.
      const into = Math.min(Math.max((vh - r.top) / vh, 0), 1);
      api?.setStrength(0.5 + 0.5 * into);
      // Fade out as the section's end passes the middle of the screen.
      const out = Math.min(Math.max((r.bottom - vh * 0.35) / (vh * 0.4), 0), 1);
      wrap!.style.opacity = String(out);
      const nowOn = out > 0.01;
      if (nowOn !== onStage) {
        onStage = nowOn;
        api?.setRunning(onStage && !document.hidden);
      }
    }

    function onPointer(e: PointerEvent) {
      if (!api || e.pointerType !== "mouse") return;
      api.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      // Beads are pickable in the overview only, and never through UI.
      const overUi = (e.target as Element | null)?.closest("a, button, input, textarea, [role='button']");
      const next = focus === null && !overUi ? api.pick(e.clientX, e.clientY) : null;
      if (next !== hover) {
        hover = next;
        api.setHover(next);
        document.documentElement.toggleAttribute("data-graph-hover", next !== null);
      }
    }

    function onClick(e: MouseEvent) {
      if (hover === null) return;
      if ((e.target as Element | null)?.closest("a, button, input, textarea, [role='button']")) return;
      if (window.getSelection()?.toString()) return;
      router.push(`/work/${slugs[hover]}`);
    }

    function onFocus(e: Event) {
      const { slug } = (e as CustomEvent<FocusDetail>).detail;
      const idx = slug ? slugs.indexOf(slug) : -1;
      focus = idx >= 0 ? idx : null;
      api?.setFocus(focus);
      if (focus !== null && hover !== null) {
        hover = null;
        api?.setHover(null);
        document.documentElement.removeAttribute("data-graph-hover");
      }
    }

    // Touch: a mostly-horizontal swipe throws the graph round. Listeners are
    // passive, so vertical scrolling is never blocked.
    let touch: { x: number; y: number; t: number } | null = null;
    function onTouchStart(e: TouchEvent) {
      if (e.touches.length !== 1 || !onStage) return (touch = null), undefined;
      const t = e.touches[0];
      touch = { x: t.clientX, y: t.clientY, t: performance.now() };
    }
    function onTouchMove(e: TouchEvent) {
      if (!touch || !api) return;
      const t = e.touches[0];
      const now = performance.now();
      const dx = t.clientX - touch.x;
      const dy = t.clientY - touch.y;
      const dt = Math.max(now - touch.t, 8);
      if (Math.abs(dx) > Math.abs(dy) * 1.2) api.nudge((dx / dt) * 1000 * 0.008);
      touch = { x: t.clientX, y: t.clientY, t: now };
    }
    function onTouchEnd() {
      touch = null;
    }

    function onVisibility() {
      api?.setRunning(onStage && !document.hidden);
    }

    const themeObserver = new MutationObserver(() => api?.setPalette(readPalette()));
    const resize = new ResizeObserver(measure);

    import("./scene")
      .then(({ createScene }) => {
        if (disposed) return;
        api = createScene(canvas, graph, readPalette(), { reduced, compact });
        if (compact) api.setStrength(0.8);
        else api.onFrame(placeLabels);
        measure();
        onScroll();
        document.documentElement.setAttribute("data-graph", compact ? "compact" : "full");
        wrap.setAttribute("data-ready", "");
        resize.observe(wrap);
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
        window.addEventListener("scroll", onScroll, { passive: true });
        if (compact) {
          window.addEventListener("touchstart", onTouchStart, { passive: true });
          window.addEventListener("touchmove", onTouchMove, { passive: true });
          window.addEventListener("touchend", onTouchEnd, { passive: true });
        } else {
          window.addEventListener("pointermove", onPointer, { passive: true });
          window.addEventListener("click", onClick);
          window.addEventListener(FOCUS_EVENT, onFocus);
        }
        document.addEventListener("visibilitychange", onVisibility);
      })
      .catch(() => {});

    return () => {
      disposed = true;
      resize.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("click", onClick);
      window.removeEventListener(FOCUS_EVENT, onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      document.documentElement.removeAttribute("data-graph");
      document.documentElement.removeAttribute("data-graph-hover");
      pool.forEach((el) => el.remove());
      api?.dispose();
    };
  }, [graph, slugs, router]);

  return (
    <div ref={wrapRef} className="graph-stage" aria-hidden="true">
      <canvas ref={canvasRef} className="graph-canvas" />
      <div className="graph-veil" />
      <div ref={labelsRef} className="graph-labels" />
    </div>
  );
}
