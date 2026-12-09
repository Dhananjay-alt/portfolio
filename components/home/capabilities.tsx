import { Reveal } from "@/components/motion/reveal";
import { SplitHeading } from "@/components/motion/split-heading";
import { CapabilityList, type Capability } from "@/components/home/capability-list";

const CAPABILITIES: Capability[] = [
  {
    title: "Realtime collaboration",
    body: "Concurrent editing without locks, presence that feels local, and untrusted code isolated in ephemeral sandboxes.",
    stack: "Yjs, Hocuspocus, Docker, Postgres RLS",
    href: "/work/syncspace",
    proof: "SyncSpace",
    hue: "--hue-realtime",
  },
  {
    title: "Smart contracts",
    body: "Solidity built test-first with fuzzing and invariants — from ERC-721 provenance to automated liquidity routing.",
    stack: "Solidity, Foundry, ERC-721, ENS, viem",
    href: "/work/paygent",
    proof: "Paygent",
    hue: "--hue-contracts",
  },
  {
    title: "Code intelligence",
    body: "Static dependency mapping, cycle detection and AI summaries anchored to the import graph rather than guesswork.",
    stack: "FastAPI, NetworkX, Groq Llama 3.3",
    href: "/work/repo-analyzer",
    proof: "Repo Analyzer",
    hue: "--hue-intel",
  },
  {
    title: "Product engineering",
    body: "Interfaces that hydrate quickly, respect reduced motion and keyboard users, and stay legible under load.",
    stack: "Next.js, React, TypeScript, Tailwind",
    href: "/work",
    proof: "All work",
    hue: "--hue-product",
  },
  {
    title: "Systems",
    body: "Parsers and data paths written with memory layout and concurrency in mind.",
    stack: "Rust, C++, WebAssembly",
    href: "/about#toolbox",
    proof: "The stack",
    hue: "--hue-systems",
  },
];

/** The five disciplines, each with its own hue — a ruled list, no cards, no icons. */
export function Capabilities() {
  return (
    <section aria-labelledby="capabilities-heading" className="section-y rule">
      <div className="container-page">
        <div className="grid-12 items-end gap-y-6">
          <SplitHeading id="capabilities-heading" className="text-h1 md:col-span-6">
            What I build
          </SplitHeading>
          <Reveal as="p" className="text-lead text-mute md:col-span-5 md:col-start-8">
            Five disciplines, one habit: treat correctness as a property of the data model, not an
            afterthought.
          </Reveal>
        </div>

        <CapabilityList items={CAPABILITIES} />
      </div>
    </section>
  );
}
