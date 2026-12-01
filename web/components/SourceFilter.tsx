"use client";
/**
 * Filters the server-rendered source list in place, and opens the facts of a source or fact named
 * in the URL hash so a citation lands on its quote.
 */
import { useEffect, useState } from "react";

export function SourceFilter({ count }: { count: number }) {
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(count);
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      const el = document.getElementById(id);
      const details = el?.closest("details") ?? el?.querySelector("details");
      if (details) details.open = true;
      el?.scrollIntoView({ block: "start" });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  useEffect(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    for (const li of document.querySelectorAll<HTMLElement>("#source-list > li")) {
      const hay = `${li.dataset.search ?? ""} ${li.textContent?.toLowerCase() ?? ""}`;
      const ok = words.every((w) => hay.includes(w));
      li.hidden = !ok;
      if (ok) n++;
    }
    setShown(n);
  }, [q]);
  return (
    <div className="filters">
      <input
        type="search"
        placeholder="Filter by title, author, publisher or claim"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Filter sources"
      />
      <span className="muted">
        {shown.toLocaleString("en-US")} of {count.toLocaleString("en-US")}
      </span>
    </div>
  );
}
