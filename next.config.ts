import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Case studies moved from /projects to /work; keep every old link alive.
  async redirects() {
    return [
      { source: "/projects", destination: "/work", permanent: true },
      { source: "/projects/:slug", destination: "/work/:slug", permanent: true },
      // The blog was removed; send old post links and the feed to the work.
      { source: "/blog/:slug*", destination: "/work", permanent: true },
      { source: "/feed.xml", destination: "/work", permanent: true },
      // Skills and the playground were folded away: the stack lives on /about.
      { source: "/skills", destination: "/about#toolbox", permanent: true },
      { source: "/playground", destination: "/work", permanent: true },
    ];
  },
};

export default nextConfig;
