# Dhananjay Hire — portfolio

My personal site: selected work, case studies, experience and open-source contributions.

**Live:** https://portfolio-ten-iota-iuzcp08354.vercel.app

Built with Next.js 16, React 19, Tailwind v4 and GSAP. All content lives in typed files under `content/`.

```bash
pnpm install
pnpm dev     # http://localhost:3000
```

Copy `.env.example` to `.env.local` to enable contact-form email (optional).

To add a project, create `content/projects/<slug>.ts` (copy an existing one) and register it in
`content/projects/index.ts`. Its case-study page, sitemap entry and listings are generated from it.
