import type { Metadata } from "next";
import { T } from "../../components/T";
import { data } from "../../lib/data";
import { COLLECTIONS, collection, schemas } from "../../lib/downloads";
import { REPO, SITE } from "../../lib/site";

export const metadata: Metadata = {
  title: "Data and schemas",
  description:
    "Download Tephra's versioned dataset: sources, facts, the dependency graph, scenarios, the dissemination network, the historical record and their JSON Schemas.",
};

const size = (x: unknown) => {
  const b = JSON.stringify(x).length;
  return b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`;
};

const count = (x: unknown) => (Array.isArray(x) ? `${x.length.toLocaleString("en-US")} items` : "");

export default function DataPage() {
  const d = data();
  return (
    <div className="page">
      <header className="page-head">
        <span className="eyebrow">Data</span>
        <h1>Data and schemas</h1>
        <p className="lede">
          The site is a rendering of this dataset. Version {d.manifest.version}, schema{" "}
          {d.manifest.schemaVersion}, updated {d.manifest.updated}. Research and data are{" "}
          {d.manifest.license}; every file below is served with open CORS so you can load it from
          anywhere.
        </p>
      </header>
      <div className="split">
        <div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">File</th>
                  <th scope="col">Contents</th>
                  <th scope="col">Size</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(COLLECTIONS).map(([file, c]) => {
                  const x = collection(file as keyof typeof COLLECTIONS);
                  return (
                    <tr key={file}>
                      <td>
                        <a href={`/data/${file}`} className="mono">
                          {file}
                        </a>
                      </td>
                      <td>
                        <b>{c.label}</b>
                        <span className="muted">
                          {c.note} {count(x)}
                        </span>
                      </td>
                      <td className="num">{size(x)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <h2 className="ex-h">JSON Schemas</h2>
          <p className="ex-note">Generated from the zod schemas the loader validates with.</p>
          <ul className="plain mono">
            {schemas().map((f) => (
              <li key={f}>
                <a href={`/schema/${f}`}>{f}</a>
              </li>
            ))}
          </ul>
          {d.manifest.changes.length > 0 && (
            <>
              <h2 className="ex-h">Changes</h2>
              <ul className="plain">
                {d.manifest.changes.map((c) => (
                  <li key={c.version}>
                    <b className="mono">{c.version}</b> <span className="muted">{c.date}</span>{" "}
                    <T s={c.summary} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <aside className="aside-card">
          <h2>Use it</h2>
          <pre className="mono code-small">{`curl ${SITE}/data/nodes.json`}</pre>
          <p className="ex-note">
            Or clone the <a href={REPO}>repository</a>: <code>data/</code> is the source of truth,{" "}
            <code>pnpm check</code> validates it, and <code>pnpm model</code> runs the fallout model
            from the command line.
          </p>
          <h2>Correct it</h2>
          <p className="ex-note">
            Every record names its source and quote. If one is wrong, open an issue or a pull
            request against <code>data/</code> or <code>research/</code>.
          </p>
        </aside>
      </div>
    </div>
  );
}
