import Link from "next/link";
import { getWorkItems } from "@/lib/work";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeading } from "@/components/motion/split-heading";
import { WorkList } from "@/components/work/work-list";
import { FeaturedWork } from "@/components/home/featured-work";

/** Lead with the projects that have a real screen to show; the rest follow as rows. */
const FEATURED = 4;

export function SelectedWork() {
  const items = getWorkItems();
  const featured = items.filter((item) => item.hero).slice(0, FEATURED);
  const rest = items.filter((item) => !featured.includes(item));
  return (
    <section id="work" aria-labelledby="work-heading" className="section-y">
      <div className="container-page">
        <div className="grid-12 items-end gap-y-6">
          <SplitHeading id="work-heading" className="text-h1 md:col-span-6">
            Selected work
          </SplitHeading>
          <Reveal as="p" className="text-lead text-mute md:col-span-5 md:col-start-8">
            Realtime collaboration, on-chain protocols and AI tooling — each shipped from data model
            to interface.
          </Reveal>
        </div>

        <div className="mt-[clamp(40px,6vw,80px)]">
          <FeaturedWork items={featured} />
        </div>

        <div className="mt-[clamp(56px,8vw,112px)]">
          <WorkList items={rest} />
        </div>

        <Reveal className="mt-8 flex justify-end">
          <Link href="/work" className="tap link">
            All work
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
