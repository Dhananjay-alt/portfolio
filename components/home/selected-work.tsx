import Link from "next/link";
import { getWorkItems } from "@/lib/work";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeading } from "@/components/motion/split-heading";
import { WorkChapters } from "@/components/home/work-chapters";

export function SelectedWork() {
  return (
    <section id="work" aria-labelledby="work-heading" className="section-y relative">
      <div className="container-page">
        <div className="work-intro">
          <SplitHeading id="work-heading" className="text-h1">
            Selected work
          </SplitHeading>
          <Reveal as="p" className="mt-5 text-lead text-mute">
            Realtime collaboration, on-chain protocols and AI tooling.
            {/* Only true where the full graph sits beside this list (globals.css). */}
            <span className="work-graph-note">
              {" "}
              The graph is the real stack: every node a tool, every line a project that shipped
              with it.
            </span>
          </Reveal>
        </div>

        <div className="mt-[clamp(40px,6vw,80px)]">
          <WorkChapters items={getWorkItems()} />
        </div>

        <Reveal className="mt-8">
          <Link href="/work" className="tap link">
            All work
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
