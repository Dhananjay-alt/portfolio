import type { Project } from "@/types/project";

export const anonscope: Project = {
  slug: "anonscope",
  title: "AnonScope",
  tagline: "A live observatory that measures whether Anon-RPC actually hides you from your RPC provider.",
  outcome:
    "Ran an hourly experiment suite through tor-js, Nym and Nox and published what a provider could still link.",
  tags: ["TypeScript", "Playwright", "Fly.io"],
  category: "Web3",
  secondaryCategory: "Developer Tools",
  year: 2026,
  status: "Hackathon",
  role: "Solo: design, observer, experiments, runner and deployment",
  timeline: "ETHGlobal Mumbai, Nov 2026",
  priority: 0.5,
  featured: true,
  context:
    "Built solo at ETHGlobal Mumbai (Nov 6–8, 2026) for the Ethereum Foundation's Best Use of Anon-RPC track. Anon-RPC lets wallets send RPC reads through anonymity networks instead of revealing their IP to the provider, but nobody was publicly measuring whether it works.",
  links: {
    liveDemo: "https://anonscope.fly.dev",
    github: "https://github.com/Dhananjay-alt/AnonScope",
  },
  techStack: {
    frontend: ["React", "Vite", "TypeScript"],
    backend: ["Hono", "Node.js", "SQLite"],
    web3: ["Anon-RPC", "tor-js", "Nym", "Nox", "Ethereum JSON-RPC"],
    infra: ["Fly.io", "Playwright", "GitHub Actions"],
  },
  problem:
    "The Anon-RPC spec leaves isolation strength up to each network's worker, and the networks differ in latency, reliability and how they pick exit IPs. A wallet choosing a network had no public numbers for the question that matters: can the RPC provider still tell that five addresses belong to the same person?",
  approach:
    "To measure what a provider sees, AnonScope becomes the provider. A self-run observer logs the source IP, timing and headers of every probe, then forwards allow-listed reads upstream. A browser harness sends a fixed experiment suite through each network: boot time, repeated block-number reads, and five fresh synthetic wallets querying balance and nonce over three rounds, with and without each network's isolation options. A scheduled Playwright runner repeats the suite every hour, and the results feed a public scoreboard, a leak view and a scores.json that wallets can consume.",
  architecture: [
    { layer: "Prober", detail: "React app that drives each network's Anon-RPC worker through the experiment suite" },
    { layer: "Observer", detail: "Hono on Node: logs what a provider would see per probe, forwards allowed reads, serves the app" },
    { layer: "Runner", detail: "Headless Chromium on Fly.io, started hourly, capped at 20 minutes per run" },
    { layer: "Results", detail: "SQLite with 14-day retention; scoreboard, leak graph and scores.json from the last six runs" },
  ],
  features: [
    {
      title: "Wallet unlinkability score",
      description:
        "Counts how many of the ten pairs among five wallets share an exit IP within 60 seconds, or coincide within 250 ms across rounds, for each network and isolation option.",
    },
    {
      title: "Leak view",
      description:
        "A graph of the five wallets per run, with an edge wherever a provider could link two of them, side by side for passthrough and each network.",
    },
    {
      title: "Scores for wallets",
      description:
        "A public scores.json with boot time, latency, overhead, error rate and a verdict per network, so a wallet can choose a network from data.",
    },
    {
      title: "Pinned, verified worker bundles",
      description:
        "Worker bundles are read from the specifier contracts at build time, keccak-verified and self-hosted, so visitors never fetch them from a third-party CDN.",
    },
  ],
  challenges: [
    {
      title: "Measuring without becoming the leak",
      description:
        "Every request the app makes is listed in a traffic table, and only two raw fetch calls exist in the web package. Every RPC read goes through the network's worker, so the tool doesn't expose the people using it.",
    },
    {
      title: "Telling a broken mechanism from a broken network",
      description:
        "A result is marked unsupported only if the isolation calls fail while the network works before and after them, and inconclusive if the network itself went down, so an outage never reads as a privacy verdict.",
    },
    {
      title: "Running in public on a student budget",
      description:
        "One machine per app, an hourly runner with a 20-minute cap, a 2 GB daily egress limit, a watchdog workflow and a kill switch kept the worst case for the whole event at about $3.",
    },
  ],
  decisions: [
    {
      title: "Run our own observer",
      choice: "Measure against an RPC endpoint we control, not a public provider.",
      rationale:
        "Only the provider sees source IPs and timing. Path labels give ground truth per network, variant and wallet, while the scoring adversary still uses only what a real provider would see.",
    },
    {
      title: "Synthetic wallets",
      choice: "Five fresh addresses per run, never real ones.",
      rationale: "The experiment needs linkable identities, not real balances, and nobody's address ends up in the logs.",
    },
    {
      title: "Median of the last six runs",
      choice: "Score each network on its recent median, not a single run.",
      rationale:
        "Nym and Nox error rates swung from 0% to over half between runs, so a single run would rank them by luck.",
    },
  ],
  lessons: [
    "To measure privacy, you have to stand where the adversary stands.",
    "An isolation option is a claim until something checks it. In these runs, one exit IP linked every wallet pair on every network that booted, with or without the isolation key.",
    "Spending limits belong in the deployment from day one, not in a reminder.",
  ],
  metrics: [
    { label: "Networks measured", value: "tor-js, Nym, Nox and a passthrough baseline" },
    { label: "Tests", value: "72 unit tests" },
    { label: "Built", value: "Solo, in one hackathon weekend" },
  ],
  media: {
    hero: "/images/work/anonscope-scoreboard.jpg",
    screenshots: [
      { src: "/images/work/anonscope-leak.jpg", alt: "AnonScope leak view: five wallets linked by shared exit IP without anonymization, compared against the same run through Nym" },
    ],
  },
  accent: "#22304a",
};
