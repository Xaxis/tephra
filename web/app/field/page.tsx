import type { Metadata } from "next";
import { Explorer } from "../../components/explorer/Explorer";
import { data } from "../../lib/data";
import { explorerData } from "../../lib/explorer-data";

export const metadata: Metadata = {
  title: "Field",
  description:
    "Watch a cryptographic break spread from one primitive through protocols, systems, sectors and society.",
};

export default function FieldPage() {
  const first = data().scenarios[0]?.id ?? "crqc";
  return <Explorer data={explorerData()} initialScenario={first} />;
}
