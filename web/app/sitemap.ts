import type { MetadataRoute } from "next";
import { data } from "../lib/data";
import { NAV, SITE } from "../lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const d = data();
  const updated = d.manifest.updated;
  const paths = [
    "/",
    ...NAV.map((n) => n.href),
    "/sources",
    "/data",
    ...d.scenarios.map((s) => `/field/${s.id}`),
    ...d.cases.map((c) => `/record/${c.id}`),
    ...d.nodes.map((n) => `/atlas/${n.id}`),
  ];
  return [...new Set(paths)].map((p) => ({ url: `${SITE}${p}`, lastModified: updated }));
}
