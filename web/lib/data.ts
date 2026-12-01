import "server-only";
import { check } from "@tephra/core/check";
import { load } from "@tephra/core/load";
import type { Dataset } from "@tephra/core/schema";

let cached: Dataset | undefined;

const CLASS_ORDER = [
  "quantum",
  "classical-math",
  "hash",
  "symmetric",
  "pqc",
  "randomness",
  "implementation",
  "trust",
];

/** The dataset, loaded and checked once per build. A broken dataset fails the build. */
export function data(): Dataset {
  if (cached) return cached;
  const d = load();
  const problems = check(d);
  if (problems.length) {
    throw new Error(
      `data/ has ${problems.length} problems:\n${problems
        .slice(0, 20)
        .map((p) => `  ${p.where}: ${p.message}`)
        .join("\n")}`,
    );
  }
  // Scenarios in the order the site presents them: from the most studied threat to the subtlest.
  d.scenarios.sort((a, b) => CLASS_ORDER.indexOf(a.class) - CLASS_ORDER.indexOf(b.class));
  cached = d;
  return d;
}

export function byId<T extends { id: string }>(xs: T[]): Map<string, T> {
  return new Map(xs.map((x) => [x.id, x]));
}
