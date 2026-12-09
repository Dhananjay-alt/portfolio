"use client";

import { useEffect, useRef } from "react";
import { whenIdle } from "@/lib/gsap";
import { REDUCED_MOTION_QUERY } from "@/lib/motion";

const GAP = 26; // px between dots
const DOT = 1.1; // dot radius, px
const REACH = 190; // pointer influence radius, px
const PUSH = 34; // max displacement under the pointer, px
const STIFFNESS = 0.08; // spring back to rest
const DAMPING = 0.82;
const RIPPLE_SPEED = 0.9; // px per ms
const RIPPLE_WIDTH = 70;
const RIPPLE_PUSH = 20;
/** A slow diagonal band of light that sweeps the grid while nothing else moves it. */
const SWEEP_SPEED = 0.00045; // radians per ms
const SWEEP_FREQ = 0.0042; // radians per px

type Ripple = { x: number; y: number; t0: number };

/** Resolve any CSS colour (including var()) to [r, g, b]. */
function readColor(el: Element, prop: string): [number, number, number] {
  const probe = document.createElement("span");
  probe.style.color = `var(${prop})`;
  probe.style.display = "none";
  el.appendChild(probe);
  const rgb = getComputedStyle(probe).color.match(/\d+(\.\d+)?/g)?.map(Number) ?? [128, 128, 128];
  probe.remove();
  return [rgb[0], rgb[1], rgb[2]];
}

/**
 * The hero's background: a quiet dot grid that answers the pointer. Dots near
 * the cursor are pushed aside and warm toward the accent, then spring home;
 * a click or tap on empty space sends a ripple across the field.
 *
 * At rest a slow band of light sweeps diagonally across the dots.
 *
 * Canvas 2D, decorative (aria-hidden, no pointer events of its own). It starts
 * once the main thread is idle, stops while off-screen or the tab is hidden, re-reads its colours on theme change,
 * and under reduced motion draws the grid once and never moves.
 */
export function HeroField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia(REDUCED_MOTION_QUERY).matches;
    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    // Per dot: offset x/y and velocity x/y, packed for speed.
    let ox = new Float32Array(0);
    let oy = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let base: [number, number, number] = [128, 128, 128];
    let accent: [number, number, number] = [185, 58, 21];

    const pointer = { x: -9999, y: -9999, active: false };
    const ripples: Ripple[] = [];
    let raf = 0;
    let visible = true;

    function colors() {
      base = readColor(host!, "--field");
      accent = readColor(host!, "--accent");
    }

    function resize() {
      const rect = host!.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / GAP) + 1;
      rows = Math.ceil(height / GAP) + 1;
      const n = cols * rows;
      ox = new Float32Array(n);
      oy = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      draw(performance.now());
    }

    /** One frame: integrate springs and paint. Returns whether to keep looping. */
    function draw(now: number): boolean {
      ctx!.clearRect(0, 0, width, height);
      const offX = ((width % GAP) / 2) | 0;
      const offY = ((height % GAP) / 2) | 0;

      for (let r = ripples.length - 1; r >= 0; r--) {
        if ((now - ripples[r].t0) * RIPPLE_SPEED > Math.hypot(width, height)) ripples.splice(r, 1);
      }

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const i = row * cols + col;
          const hx = offX + col * GAP;
          const hy = offY + row * GAP;

          if (!reduced) {
            let tx = 0;
            let ty = 0;
            if (pointer.active) {
              const dx = hx - pointer.x;
              const dy = hy - pointer.y;
              const d = Math.hypot(dx, dy);
              if (d < REACH && d > 0.001) {
                const f = (1 - d / REACH) ** 2 * PUSH;
                tx += (dx / d) * f;
                ty += (dy / d) * f;
              }
            }
            for (const rp of ripples) {
              const dx = hx - rp.x;
              const dy = hy - rp.y;
              const d = Math.hypot(dx, dy);
              const front = (now - rp.t0) * RIPPLE_SPEED;
              const band = 1 - Math.abs(d - front) / RIPPLE_WIDTH;
              if (band > 0 && d > 0.001) {
                const fade = Math.max(0, 1 - front / 900);
                const f = band * band * RIPPLE_PUSH * fade;
                tx += (dx / d) * f;
                ty += (dy / d) * f;
              }
            }
            vx[i] = (vx[i] + (tx - ox[i]) * STIFFNESS) * DAMPING;
            vy[i] = (vy[i] + (ty - oy[i]) * STIFFNESS) * DAMPING;
            ox[i] += vx[i];
            oy[i] += vy[i];
          }

          // Displacement drives both size and the warm-up toward the accent;
          // the sweep only lifts brightness.
          const disp = Math.min(Math.hypot(ox[i], oy[i]) / PUSH, 1);
          const wave = reduced ? 0 : Math.max(0, Math.sin((hx + hy * 0.6) * SWEEP_FREQ - now * SWEEP_SPEED)) ** 6;
          const cr = base[0] + (accent[0] - base[0]) * disp;
          const cg = base[1] + (accent[1] - base[1]) * disp;
          const cb = base[2] + (accent[2] - base[2]) * disp;
          ctx!.fillStyle = `rgba(${cr | 0},${cg | 0},${cb | 0},${0.38 + wave * 0.45 + disp * 0.55})`;
          const s = DOT + wave * 0.35 + disp * 1.4;
          ctx!.fillRect(hx + ox[i] - s, hy + oy[i] - s, s * 2, s * 2);
        }
      }
      // The sweep keeps the loop running; it stops off-screen and in hidden tabs.
      return !reduced;
    }

    function loop(now: number) {
      raf = 0;
      if (!visible || document.hidden) return;
      if (draw(now)) raf = requestAnimationFrame(loop);
    }

    function wake() {
      if (!reduced && !raf && visible && !document.hidden) raf = requestAnimationFrame(loop);
    }

    function local(e: PointerEvent) {
      const rect = host!.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top, inside: e.clientY >= rect.top && e.clientY <= rect.bottom };
    }

    function onMove(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      const p = local(e);
      pointer.x = p.x;
      pointer.y = p.y;
      pointer.active = p.inside;
      wake();
    }

    function onLeave() {
      pointer.active = false;
      wake();
    }

    function onDown(e: PointerEvent) {
      // Only empty space ripples; links and buttons keep their own meaning.
      if ((e.target as Element).closest("a, button, input, textarea, select")) return;
      const p = local(e);
      ripples.push({ x: p.x, y: p.y, t0: performance.now() });
      if (ripples.length > 4) ripples.shift();
      wake();
    }

    let started = false;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    const ro = new ResizeObserver(() => started && resize());
    const mo = new MutationObserver(() => {
      colors();
      draw(performance.now());
    });
    const onVisibility = () => wake();

    const cancelIdle = whenIdle(() => {
      started = true;
      colors();
      resize();
      canvas.dataset.ready = "";
      io.observe(host);
      ro.observe(host);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      if (reduced) return;
      window.addEventListener("pointermove", onMove, { passive: true });
      host.addEventListener("pointerleave", onLeave);
      host.addEventListener("pointerdown", onDown);
      document.addEventListener("visibilitychange", onVisibility);
    });

    return () => {
      cancelIdle();
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="hero-field" />;
}
