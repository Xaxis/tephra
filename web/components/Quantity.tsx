import type { Quantity as Q } from "@tephra/core/schema";
import { data } from "../lib/data";
import { para, refs } from "../lib/text";
import { Cites } from "./Cites";
import { Inline } from "./Prose";

/**
 * A model input as the reader should see it: its value, and whether it is a record (with its
 * fact and sources) or an assumption (with its range, confidence and basis).
 */
export function Quantity({
  q,
  label,
  fmt = String,
}: {
  q: Q;
  label: string;
  fmt?: (v: number) => string;
}) {
  if (q.kind === "ref") {
    const a = data().assumptions.find((x) => x.id === q.ref);
    const v = a ? (q.complement ? 1 - a.value * q.scale : a.value * q.scale) : Number.NaN;
    return (
      <div className="quantity">
        <span>
          {label}: <b>{fmt(v)}</b> <span className="chip chip-assumption">Assumption</span>
        </span>
        <span className="basis-text">Set by the shared assumption “{a?.label ?? q.ref}”.</span>
      </div>
    );
  }
  if (q.kind === "record") {
    const f = data().facts.find((x) => x.id === q.fact);
    return (
      <div className="quantity">
        <span>
          {label}: <b>{fmt(q.value)}</b> <span className="chip chip-record">Record</span>
        </span>
        {f && (
          <span className="basis-text">
            {f.claim} <Cites refs={refs(f.sources)} />
          </span>
        )}
      </div>
    );
  }
  return (
    <div className="quantity">
      <span>
        {label}: <b>{fmt(q.value)}</b>{" "}
        <span className="muted">
          ({fmt(q.low)} to {fmt(q.high)})
        </span>{" "}
        <span className="chip chip-assumption">Assumption</span>{" "}
        <span className="conf" title={`Confidence: ${q.confidence}`}>
          <i data-on="true" />
          <i data-on={q.confidence !== "low"} />
          <i data-on={q.confidence === "high"} />
        </span>
      </span>
      <span className="basis-text">
        <Inline p={para(q.basis)} />
      </span>
    </div>
  );
}
