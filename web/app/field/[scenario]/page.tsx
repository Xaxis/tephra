import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Explorer } from "../../../components/explorer/Explorer";
import { data } from "../../../lib/data";
import { explorerData } from "../../../lib/explorer-data";

export const dynamicParams = false;

export function generateStaticParams() {
  return data().scenarios.map((s) => ({ scenario: s.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ scenario: string }>;
}): Promise<Metadata> {
  const { scenario } = await params;
  const s = data().scenarios.find((x) => x.id === scenario);
  return s ? { title: s.title, description: s.short } : {};
}

export default async function FieldScenario({ params }: { params: Promise<{ scenario: string }> }) {
  const { scenario } = await params;
  if (!data().scenarios.some((s) => s.id === scenario)) notFound();
  return <Explorer data={explorerData()} initialScenario={scenario} />;
}
