import { Reveal } from "@/components/motion/reveal";
import { ScrollFillHeading } from "@/components/home/scroll-fill-heading";

export function Philosophy() {
  return (
    <section aria-labelledby="philosophy-heading" className="section-y rule">
      <div className="container-page">
        <ScrollFillHeading
          id="philosophy-heading"
          className="text-display max-w-[16ch]"
          lead="Correctness belongs in the"
          accent="data model."
        />
        <div className="grid-12 mt-12">
          <div className="md:col-span-6 md:col-start-7">
            <Reveal as="p" className="text-lead">
              I design and ship complete systems — from realtime CRDT apps to on-chain protocols and
              agentic developer tools. Pick the right primitive over the clever hack, and the
              interface gets to stay simple.
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
