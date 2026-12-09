import Link from "next/link";
import type { CSSProperties } from "react";
import { MagneticButton } from "@/components/motion/magnetic-button";
import { ProofTicker, type Proof } from "@/components/home/proof-ticker";

const i = (n: number) => ({ "--i": n }) as CSSProperties;

/** Real, checkable facts. Each links to where it is shown in full. */
const PROOF: Proof[] = [
  { text: "Two pull requests merged into x402, the HTTP payments protocol.", href: "/open-source" },
  { text: "ENS partner prize at ETHGlobal HackMoney, with Paygent.", href: "/work/paygent" },
  { text: "Top contributor to Onleash: 26 merged pull requests.", href: "/work/onleash" },
];

/**
 * The name, set as large as the page allows: "Dhananjay" runs edge to edge
 * and "Hire" leaves room beside it for one sentence of role and one rotating
 * line of proof. The CTAs sit beneath.
 *
 * The name's lines are masked in the server HTML and animated by CSS
 * (`[data-intro]` in globals.css), so the reveal starts on first paint and
 * the largest element never waits for JavaScript.
 */
export function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="container-page hero flex flex-col pb-4 pt-10 md:pb-[clamp(48px,9vh,104px)] md:pt-[clamp(56px,11vh,128px)]"
    >
      <div className="hero-lockup">
        <h1 id="hero-heading" className="hero-name">
          <span className="line-mask" data-intro="line" style={i(0)}>
            <span>Dhananjay</span>
          </span>{" "}
          <span className="line-mask" data-intro="line" style={i(1)}>
            <span>Hire</span>
          </span>
        </h1>

        <div className="hero-aside" data-intro="fade" style={i(1)}>
          <p className="text-lead text-mute">
            Full-stack and Web3 engineer at IIT Roorkee. I build realtime apps, on-chain protocols
            and AI developer tools, from the data model to the interface.
          </p>
          <ProofTicker items={PROOF} />
        </div>
      </div>

      <div data-intro="fade" style={i(2)} className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
        <MagneticButton>
          <Link href="#work" className="btn btn-fill">
            View selected work
          </Link>
        </MagneticButton>
        <Link href="/resume" className="tap link">
          Read the résumé
        </Link>
      </div>
    </section>
  );
}
