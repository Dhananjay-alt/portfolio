export type ExperienceEntry = {
  title: string;
  org: string;
  period: string;
  kind: "Hackathon" | "Project" | "Community" | "Education";
  description: string;
  highlights?: string[];
  href?: string; // internal project link where relevant
};

/** Reverse-chronological timeline, from Dhananjay's résumé. */
export const experience: ExperienceEntry[] = [
  {
    title: "Onleash: identity and access for AI agents",
    org: "ETHGlobal, Agentic Markets",
    period: "Dec 2026",
    kind: "Hackathon",
    description:
      "Co-built an access layer where agents get an ENS identity and a scoped, revocable connection per app, with Bloxchain-governed on-chain receipts. Top contributor, with 26 merged pull requests across the API, receiving portal and web app.",
    highlights: ["ENSv2", "ERC-8004", "Bloxchain", "Fastify + Postgres"],
    href: "/work/onleash",
  },
  {
    title: "AnonScope: an observatory for Anon-RPC",
    org: "ETHGlobal Mumbai",
    period: "Nov 2026",
    kind: "Hackathon",
    description:
      "Built solo for the Ethereum Foundation's Anon-RPC track: a live observatory that runs an hourly experiment suite through tor-js, Nym and Nox and publishes whether an RPC provider can still link a user's wallets.",
    highlights: ["TypeScript", "Hono", "Playwright", "Fly.io"],
    href: "/work/anonscope",
  },
  {
    title: "GhostCommits: pseudonymous contributions, shielded rewards",
    org: "Zcash, Free Society Hackathon",
    period: "Nov 2026",
    kind: "Hackathon",
    description:
      "Built with Samarth: contribute to open source under an identity you choose and receive a shielded Zcash testnet reward for merged work. I redesigned the frontend and made its 3D and 2D launch ads entirely in code.",
    highlights: ["Zcash", "Node.js", "GitHub App", "Remotion"],
    href: "/work/ghostcommits",
  },
  {
    title: "Open-source contributor, x402",
    org: "x402 Foundation",
    period: "Nov–Dec 2026",
    kind: "Project",
    description:
      "Two merged pull requests in the open HTTP payments protocol: Go tests for the additive settlement enrichment policy, and Python tests for SVM instruction-layout edge cases.",
    highlights: ["Go", "Python", "Solana (SVM)", "Payments"],
  },
  {
    title: "Operations Team",
    org: "Esports IITR",
    period: "Nov 2024 — Present",
    kind: "Community",
    description:
      "Run on-ground operations and crowd management for esports events, and built an internal tool to automate score and points tracking during live matches.",
    highlights: ["Event ops", "Automation"],
  },
  {
    title: "Repo Analyzer — dependency visualizer with AI",
    org: "GDSC IIT Roorkee, Open Summer of Code",
    period: "Jun–Jul 2026",
    kind: "Project",
    description:
      "Solo build: static dependency mapping via Python's ast, circular-dependency detection (networkx), complexity metrics (radon), and cached, context-aware LLM file summaries.",
    highlights: ["FastAPI", "React Flow", "networkx", "Groq"],
    href: "/work/repo-analyzer",
  },
  {
    title: "SyncSpace — realtime collaborative workspace",
    org: "MDG Space, IIT Roorkee",
    period: "May–Jun 2026",
    kind: "Project",
    description:
      "Real-time notes + code editor using Yjs CRDTs over a custom Hocuspocus WebSocket server with Postgres snapshots and row-level security; per-run Docker sandbox for untrusted Python.",
    highlights: ["Yjs CRDTs", "Hocuspocus", "Postgres RLS", "Docker"],
    href: "/work/syncspace",
  },
  {
    title: "Vision-powered score & leaderboard tracker",
    org: "Esports IITR",
    period: "Mar–Apr 2026",
    kind: "Project",
    description:
      "Full-stack app that extracts BGMI match results from screenshots via a Groq vision-language model, with human-in-the-loop review, RapidFuzz roster matching, and config-driven scoring.",
    highlights: ["FastAPI", "Groq vision", "RapidFuzz", "Postgres"],
  },
  {
    title: "Coordinator — Esports vertical",
    org: "Cognizance, IIT Roorkee",
    period: "Mar 2026",
    kind: "Community",
    description:
      "Led the esports vertical of IIT Roorkee's annual technical fest — tournament logistics, registrations, scheduling, and inter-college coordination across 100+ institutions.",
  },
  {
    title: "Paygent — agentic payments & DeFi automation",
    org: "ETHGlobal, HackMoney 2026",
    period: "Jan–Feb 2026",
    kind: "Hackathon",
    description:
      "Agent-driven orchestration of liquidity allocation and on-chain settlement, with ENS-based strategy management and Solidity vault/payment/settlement contracts. Won the Integrate ENS prize.",
    highlights: ["🏆 Integrate ENS Prize", "Solidity + Foundry", "Agents", "ENS"],
    href: "/work/paygent",
  },
  {
    title: "LuxuryAuthNFT — on-chain luxury authentication",
    org: "ETHGlobal, ETHOnline 2025",
    period: "Sept 2025",
    kind: "Hackathon",
    description:
      "NFT provenance pairing physical goods with ERC-721 certificates — brand-gated minting, IPFS metadata, and public QR/hash verification. Foundry-tested Solidity, Next.js frontend.",
    highlights: ["ERC-721", "Foundry", "IPFS", "Next.js"],
    href: "/work/luxauth",
  },
  {
    title: "Volunteer — Navodaya Cell",
    org: "NSS IIT Roorkee",
    period: "Oct 2024 — May 2025",
    kind: "Community",
    description:
      "Taught Mathematics to Class 5 and Class 8 students preparing for the JNVST exam and designed mock papers on the JNVST pattern, as part of an NSS outreach initiative.",
  },
  {
    title: "B.Tech, Metallurgical & Materials Engineering",
    org: "IIT Roorkee",
    period: "2024 — 2028",
    kind: "Education",
    description:
      "Pursuing the degree while focusing heavily on software engineering — full-stack, systems, Web3, and AI.",
  },
];
