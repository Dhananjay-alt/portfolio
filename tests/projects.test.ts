import { describe, it, expect } from "vitest";
import {
  getAllProjects,
  getFeaturedProjects,
  getProjectBySlug,
  getProjectSlugs,
  getAdjacentProject,
  getAllCategories,
} from "@/lib/projects";
import { projectSchema } from "@/types/project";

describe("projects content", () => {
  it("loads exactly the seven featured projects", () => {
    const projects = getAllProjects();
    expect(projects).toHaveLength(7);
    expect(getProjectSlugs()).toEqual(
      expect.arrayContaining(["onleash", "anonscope", "syncspace", "ghostcommits", "paygent", "luxauth", "repo-analyzer"]),
    );
  });

  it("is sorted by priority with Onleash first", () => {
    const projects = getAllProjects();
    const priorities = projects.map((p) => p.priority);
    expect(priorities).toEqual([...priorities].sort((a, b) => a - b));
    expect(projects[0].slug).toBe("onleash");
  });

  it("every project passes the schema and has derived allTech", () => {
    for (const p of getAllProjects()) {
      expect(() => projectSchema.parse(p)).not.toThrow();
      expect(p.allTech && p.allTech.length).toBeGreaterThan(0);
      // allTech is de-duplicated
      expect(new Set(p.allTech).size).toBe(p.allTech!.length);
    }
  });

  it("looks up by slug and returns undefined for unknown", () => {
    expect(getProjectBySlug("paygent")?.title).toBe("Paygent");
    expect(getProjectBySlug("nope")).toBeUndefined();
  });

  it("all featured projects are marked featured", () => {
    expect(getFeaturedProjects()).toHaveLength(7);
  });

  it("adjacent project wraps around", () => {
    // repo-analyzer is last (priority 4) -> next wraps to onleash
    expect(getAdjacentProject("repo-analyzer").slug).toBe("onleash");
    expect(getAdjacentProject("onleash").slug).toBe("anonscope");
  });

  it("collects categories used across projects", () => {
    const cats = getAllCategories();
    expect(cats).toEqual(
      expect.arrayContaining(["Realtime", "Web3", "Developer Tools"]),
    );
  });

  it("Repo Analyzer records the Groq-over-Gemini decision", () => {
    const repo = getProjectBySlug("repo-analyzer")!;
    const decision = repo.decisions.find((d) => /Groq/.test(d.title));
    expect(decision).toBeDefined();
    expect(decision!.rationale).toMatch(/Gemini/);
  });
});
