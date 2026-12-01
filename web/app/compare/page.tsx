import type { Metadata } from "next";
import { Compare } from "../../components/compare/Compare";
import { explorerData } from "../../lib/explorer-data";

export const metadata: Metadata = {
  title: "Compare",
  description:
    "Two cryptographic collapse scenarios side by side on the same clock, stratum by stratum.",
};

export default function ComparePage() {
  return (
    <div className="page page-wide">
      <header className="page-head">
        <span className="eyebrow">Compare</span>
        <h1>Side by side</h1>
        <p className="lede">
          Two breaks on the same clock. Which strata each reaches, how fast, and how long until it
          cools.
        </p>
      </header>
      <Compare data={explorerData()} />
    </div>
  );
}
