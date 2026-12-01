/**
 * The dissemination model on the real network: seeded runs repeat exactly, the summary is
 * consistent with the runs, and the timing of every run is ordered the way the model promises.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { HORIZON_DAYS, simulate } from "../src/dissemination.ts";
import { load } from "../src/load.ts";

const d = load();
const input = (pathId: string) => {
  const path = d.paths.find((p) => p.id === pathId);
  assert.ok(path, pathId);
  return { actors: d.actors, channels: d.channels, assumptions: d.assumptions, path };
};

describe("simulate", () => {
  for (const p of d.paths) {
    describe(p.id, () => {
      const a = simulate(input(p.id), 400, 7);

      it("repeats exactly for the same seed", () => {
        const b = simulate(input(p.id), 400, 7);
        assert.deepEqual(b.summary, a.summary);
      });

      it("counts every run in exactly one ending", () => {
        const total = Object.values(a.summary.branches).reduce((s, x) => s + x, 0);
        assert.ok(Math.abs(total - 1) < 1e-9, String(total));
      });

      it("reports the adversary-first share its runs show", () => {
        const share = a.runs.filter((r) => r.adversaryFirst).length / a.runs.length;
        assert.equal(a.summary.adversaryFirst, share);
      });

      it("never fixes, publishes or arms anyone before the break exists, nor past the horizon", () => {
        for (const r of a.runs) {
          for (const day of [r.publicDay, r.fixDay, r.adversaryDay]) {
            assert.ok(day >= 0, String(day));
            assert.ok(day <= HORIZON_DAYS || day === Number.POSITIVE_INFINITY, String(day));
          }
        }
      });

      it("calls a run secret only when the public never learned", () => {
        for (const r of a.runs) {
          if (r.branch === "secret") assert.equal(r.publicDay, Number.POSITIVE_INFINITY);
          else assert.ok(Number.isFinite(r.publicDay), r.branch);
        }
      });

      it("records hops in time order, each from someone who already knew", () => {
        for (const r of a.runs.slice(0, 50)) {
          // Seed actors (the world at large, which can rediscover a break) know from day 0.
          const known = new Set([p.start, ...d.actors.filter((x) => x.seed).map((x) => x.id)]);
          let last = 0;
          for (const h of r.hops) {
            assert.ok(h.day >= last);
            assert.ok(known.has(h.from), `${h.from} told ${h.to} before knowing`);
            known.add(h.to);
            last = h.day;
          }
        }
      });
    });
  }

  it("a different seed gives a different history", () => {
    const first = d.paths[0]?.id as string;
    const a = simulate(input(first), 200, 1);
    const b = simulate(input(first), 200, 2);
    assert.notDeepEqual(
      a.runs.map((r) => r.publicDay),
      b.runs.map((r) => r.publicDay),
    );
  });
});
