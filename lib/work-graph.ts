import { projects } from "@/content/projects";

/**
 * The work as a graph: every project is a node, every technology it was
 * built with is a node, and an edge means "this project uses this". Shared
 * tools (Solidity, React, Postgres...) become the hubs that tie projects
 * together, so the shape of the graph is the shape of the work.
 *
 * Layout is a small 3D force simulation run once, at build time, with a
 * seeded RNG: the client receives fixed positions and does no physics.
 */

export type GraphNode = {
  id: string;
  label: string;
  kind: "project" | "tech";
  /** Number of projects using a tech; 1 for projects. */
  weight: number;
  pos: [number, number, number];
};

export type WorkGraph = {
  nodes: GraphNode[];
  /** Pairs of node indices: [project, tech]. */
  edges: [number, number][];
};

/** One name per tool, however a case study spells it. */
const ALIASES: Record<string, string> = {
  PostgreSQL: "Postgres",
  ENSv2: "ENS",
  "Yjs CRDTs": "Yjs",
  "Yjs / CRDTs": "Yjs",
  "Docker sandbox": "Docker",
  "Vercel + Railway": "Vercel",
  "Zcash (Sapling)": "Zcash",
  networkx: "NetworkX",
  TailwindCSS: "Tailwind",
};

function canonical(raw: string): string {
  const name = ALIASES[raw] ?? raw.replace(/\s*\(.*\)$/, "").trim();
  return ALIASES[name] ?? name;
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function layout(nodes: GraphNode[], edges: [number, number][]) {
  const rand = mulberry32(7);
  const n = nodes.length;
  const p = nodes.map(() => [rand() - 0.5, rand() - 0.5, rand() - 0.5].map((v) => v * 8));
  const v = nodes.map(() => [0, 0, 0]);

  for (let step = 0; step < 600; step++) {
    const cool = 1 - step / 600;
    const f = nodes.map(() => [0, 0, 0]);
    // Repulsion between every pair.
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const d = [0, 1, 2].map((k) => p[i][k] - p[j][k]);
        const dist2 = Math.max(d[0] ** 2 + d[1] ** 2 + d[2] ** 2, 0.01);
        const s = 6 / dist2;
        for (let k = 0; k < 3; k++) {
          f[i][k] += d[k] * s;
          f[j][k] -= d[k] * s;
        }
      }
    }
    // Springs along edges: a project holds its tools close.
    for (const [a, b] of edges) {
      const d = [0, 1, 2].map((k) => p[b][k] - p[a][k]);
      const dist = Math.hypot(...d) || 0.001;
      const s = (dist - 2.2) * 0.12;
      for (let k = 0; k < 3; k++) {
        f[a][k] += (d[k] / dist) * s;
        f[b][k] -= (d[k] / dist) * s;
      }
    }
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) {
        f[i][k] -= p[i][k] * 0.02; // gentle pull to the centre
        v[i][k] = (v[i][k] + f[i][k] * 0.05) * 0.82;
        p[i][k] += v[i][k] * cool;
      }
    }
  }

  // Centre and normalise to a radius of about 5 world units.
  const c = [0, 1, 2].map((k) => p.reduce((s, q) => s + q[k], 0) / n);
  const r = Math.max(...p.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2])));
  nodes.forEach((node, i) => {
    node.pos = [0, 1, 2].map((k) => +(((p[i][k] - c[k]) / r) * 5).toFixed(3)) as GraphNode["pos"];
  });
}

let cached: WorkGraph | null = null;

export function getWorkGraph(): WorkGraph {
  if (cached) return cached;

  const nodes: GraphNode[] = projects.map((p) => ({
    id: p.slug,
    label: p.title,
    kind: "project",
    weight: 1,
    pos: [0, 0, 0],
  }));
  const techIndex = new Map<string, number>();
  const edges: [number, number][] = [];

  projects.forEach((p, pi) => {
    const tools = new Set(
      [...p.tags, ...Object.values(p.techStack).flat()].map((t) => canonical(String(t))),
    );
    for (const tool of tools) {
      let ti = techIndex.get(tool);
      if (ti === undefined) {
        ti = nodes.length;
        techIndex.set(tool, ti);
        nodes.push({ id: `tech:${tool}`, label: tool, kind: "tech", weight: 0, pos: [0, 0, 0] });
      }
      nodes[ti].weight += 1;
      edges.push([pi, ti]);
    }
  });

  layout(nodes, edges);
  cached = { nodes, edges };
  return cached;
}
