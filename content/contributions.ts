/** Pull requests merged into projects Dhananjay doesn't own. Newest first. */
export type Contribution = {
  repo: string;
  repoUrl: string;
  /** One line on what the project is. */
  about: string;
  prs: { title: string; url: string; merged: string }[];
};

export const contributions: Contribution[] = [
  {
    repo: "x402-foundation/x402",
    repoUrl: "https://github.com/x402-foundation/x402",
    about: "An open payments protocol for the internet, built on HTTP 402.",
    prs: [
      {
        title: "Go tests for the additive settlement enrichment policy",
        url: "https://github.com/x402-foundation/x402/pull/4585",
        merged: "2026-12-04",
      },
      {
        title: "Python tests for exact SVM Path 1 instruction layout edge cases",
        url: "https://github.com/x402-foundation/x402/pull/4438",
        merged: "2026-11-26",
      },
    ],
  },
  {
    repo: "Samarth208P/validator0x",
    repoUrl: "https://github.com/Samarth208P/validator0x",
    about: "A zero-dependency wallet address validator for Ethereum, Solana, Bitcoin and more.",
    prs: [
      {
        title: "Compute Keccak-256 without BigInt",
        url: "https://github.com/Samarth208P/validator0x/pull/12",
        merged: "2026-11-21",
      },
      {
        title: "Throw a RangeError for an unsupported network option",
        url: "https://github.com/Samarth208P/validator0x/pull/13",
        merged: "2026-11-21",
      },
      {
        title: "Table-driven Cosmos account tests",
        url: "https://github.com/Samarth208P/validator0x/pull/14",
        merged: "2026-11-21",
      },
      {
        title: "Cardano reserved network tags and mismatch details",
        url: "https://github.com/Samarth208P/validator0x/pull/15",
        merged: "2026-11-21",
      },
    ],
  },
];
