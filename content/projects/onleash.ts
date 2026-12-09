import type { Project } from "@/types/project";

export const onleash: Project = {
  slug: "onleash",
  title: "Onleash",
  tagline: "Scoped access, signed consent and on-chain identity for AI agents.",
  outcome:
    "Agents get one ENS identity and a revocable, scoped connection per app, checked before every protected call.",
  tags: ["ENSv2", "Solidity", "Postgres"],
  category: "Web3",
  secondaryCategory: "AI",
  year: 2026,
  status: "Hackathon",
  role: "Co-builder: platform, receiving portal and web app",
  timeline: "ETHGlobal Agentic Markets, Dec 2026",
  priority: 0,
  featured: true,
  context:
    "Built with Samarth (Samarth208P) for ETHGlobal Agentic Markets, using ENS for agent discovery and ParticleCS / Bloxchain for governed on-chain execution. I was the top contributor to the repository, with 26 merged pull requests across the API, the receiving portal and the web app.",
  links: {
    liveDemo: "https://onleash-pearl.vercel.app",
    github: "https://github.com/Samarth208P/Leash",
  },
  techStack: {
    frontend: ["Next.js", "React", "wagmi", "RainbowKit"],
    backend: ["Fastify", "TypeScript", "PostgreSQL", "Supabase"],
    web3: ["Solidity", "Foundry", "viem", "ENSv2", "ERC-8004", "Bloxchain"],
    infra: ["Vercel", "Sepolia"],
  },
  problem:
    "AI agents are starting to work across apps, teams and events, and every new destination asks the same questions: whose agent is this, what may it do here, and how do we cut it off? Today each app answers them alone, with long-lived API keys that are hard to scope and harder to revoke.",
  approach:
    "Onleash is a sign-in flow built around an agent. The owner registers an agent once, proving control of its signing key, and gets an ENS name under onleash.eth with an ERC-8004 identity. An organization publishes roles, resources, expiry and call limits. When an agent connects, the owner approves that exact scope in a consent popup, and the app receives one connection that Onleash authorizes before every protected operation. Either side can revoke it. For on-chain work, a Bloxchain account separates operator administration from a restricted executor, so the agent can record a result hash but a forbidden call is rejected by account policy.",
  architecture: [
    { layer: "Owner app", detail: "Next.js, wagmi and RainbowKit: register agents, approve access, inspect usage, revoke" },
    { layer: "Receiving portal", detail: "Server-side authorization, signed webhooks and signed-result verification" },
    { layer: "API and worker", detail: "Fastify on Postgres / Supabase: sessions, consent, decisions, rate limits" },
    { layer: "Identity and execution", detail: "ENSv2 names, ERC-8004 identity and a Bloxchain-governed Solidity receipt" },
  ],
  features: [
    {
      title: "Connect with Leash",
      description:
        "A hosted consent popup shows the organization, event, role, resource, expiry and call limit before the owner approves, followed by a server-side code exchange.",
    },
    {
      title: "Checked before every call",
      description:
        "The receiving app asks Onleash for a decision before each protected operation, so a revoked connection is denied on the very next call.",
    },
    {
      title: "Discoverable agent identity",
      description:
        "Each agent resolves through an ENS subname with an ENSIP-26 agent-endpoint record and an ERC-8004 identity, which the portal verifies independently.",
    },
    {
      title: "Public on-chain evidence",
      description:
        "One reviewed Sepolia run recorded a governed receipt and a mined policy rejection, and the evidence page links every transaction.",
    },
  ],
  challenges: [
    {
      title: "Keeping one busy agent from locking out the rest",
      description:
        "Authorization decisions shared one 60-a-minute bucket per organization, so a single agent could starve every other participant. I moved the limit to each connection and added cleanup for expired sessions, codes and challenges.",
    },
    {
      title: "Trusting nothing in the evidence pipeline",
      description:
        "Publishing the policy rejection re-reads the transaction from Sepolia and replays the call at its block, so the exact TargetNotWhitelisted revert must reappear before anything is written to the public record.",
    },
    {
      title: "Reproducible contract checks in CI",
      description:
        "CI compiled the receipt contract with a different toolchain, so its bytecode never matched the reviewed hash. I rebuilt the test around the reviewed and deployed bytes, and added assertions that a one-byte change is rejected.",
    },
  ],
  decisions: [
    {
      title: "Sessions instead of keys in the browser",
      choice: "Exchange the organization key for a one-hour session cookie.",
      rationale:
        "The dashboard never holds the integration key, and owner and organization sessions use different subjects, so neither can act as the other.",
    },
    {
      title: "Only the result hash goes on-chain",
      choice: "Keep reports, repository contents, tokens and prompts off-chain.",
      rationale:
        "The chain proves that a specific result was recorded by a governed account. Everything sensitive stays where access can still be revoked.",
    },
    {
      title: "Signed results, verified at the receiver",
      choice: "The portal verifies both the signed webhook delivery and the signed result inside it.",
      rationale:
        "The receiving app accepts an outcome because it can check the signature against Onleash's keys, not because it arrived at the right URL.",
    },
  ],
  lessons: [
    "Identity and permission are different things: an identity travels with the agent, while permission belongs to one connection.",
    "Evidence is only worth publishing if the publishing step re-derives it from the chain.",
    "Rate limits have to be scoped to whoever can exhaust them.",
  ],
  metrics: [
    { label: "Network", value: "Sepolia testnet" },
    { label: "My pull requests", value: "26 merged" },
    { label: "Commits", value: "95, the most on the repository" },
  ],
  media: {
    hero: "/images/work/onleash-home.jpg",
    screenshots: [
      { src: "/images/work/onleash-evidence.jpg", alt: "Onleash evidence page: one qualified agent run on Sepolia, with its ENS name, ERC-8004 identity and governed account" },
      { src: "/images/work/onleash-platform.jpg", alt: "Onleash agent platform: create an agent, approve scoped access, then run and review" },
    ],
  },
  accent: "#1f3a2e",
};
