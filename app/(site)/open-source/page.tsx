import type { Metadata } from "next";
import { PageShell, ComingSoon } from "@/components/site/page-shell";
import { getGitHubData } from "@/lib/github";
import { profile } from "@/content/profile";
import { contributions } from "@/content/contributions";

export const metadata: Metadata = {
  title: "Open Source",
  description: "Public repositories, stars, and contributions by Dhananjay.",
};

// Revalidate hourly (matches the fetch cache).
export const revalidate = 3600;

export default async function OpenSourcePage() {
  const data = await getGitHubData();

  return (
    <PageShell
      title="Contributions, in public."
      description="Pull requests merged into other people's projects, then my own repositories from the GitHub API."
    >
      <section aria-labelledby="upstream-heading" className="mt-12">
        <h2 id="upstream-heading" className="text-h3">
          Merged upstream
        </h2>
        <ul className="mt-6 border-b border-line">
          {contributions.map((c) => (
            <li key={c.repo} className="grid gap-x-6 gap-y-3 border-t border-line py-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div>
                <a href={c.repoUrl} target="_blank" rel="noreferrer noopener" className="tap link font-medium">
                  {c.repo}
                </a>
                <p className="mt-2 text-[length:var(--text-small)] text-mute">{c.about}</p>
              </div>
              <ul className="space-y-3">
                {c.prs.map((pr) => (
                  <li key={pr.url} className="flex items-baseline justify-between gap-4">
                    <a href={pr.url} target="_blank" rel="noreferrer noopener" className="tap link">
                      {pr.title}
                    </a>
                    <time dateTime={pr.merged} className="label tabular shrink-0">
                      {new Date(pr.merged).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </time>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      {!data ? (
        <div className="rule mt-12 pt-8">
          <p className="text-muted-foreground">
            {profile.name}&apos;s GitHub isn&apos;t connected yet. Once the handle is
            set, this page will show live repositories, stars, forks, and top languages.
          </p>
          <ComingSoon phase="Phase 2 (awaiting GitHub handle)" />
        </div>
      ) : (
        <div className="mt-16 space-y-10">

          {/* Languages */}
          {data.topLanguages.length > 0 && (
            <div>
              <p className="label">
                Languages
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {data.topLanguages.map((l) => (
                  <span
                    key={l.name}
                    className="tag"
                  >
                    {l.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Repos */}
          <div>
            <p className="label">
              Top repositories
            </p>
            <div className="mt-4 border-b border-line">
              {data.repos.map((repo) => (
                <a
                  key={repo.name}
                  href={repo.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="group block border-t border-line py-5"
                >
                  <span className="tap link link-group font-medium">{repo.name}</span>
                  {repo.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                      {repo.description}
                    </p>
                  )}
                  <div className="label tabular mt-4 flex items-center gap-4">
                    {repo.language && <span>{repo.language}</span>}
                    <span>{repo.stars} stars</span>
                    <span>{repo.forks} forks</span>
                  </div>
                </a>
              ))}
            </div>
          </div>

          <a
            href={`https://github.com/${data.username}`}
            target="_blank"
            rel="noreferrer noopener"
            className="tap link"
          >
            View full profile
          </a>
        </div>
      )}
    </PageShell>
  );
}
