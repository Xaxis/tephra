import Link from "next/link";
import { data } from "../lib/data";
import { MORE, NAV, REPO } from "../lib/site";

export function Footer() {
  const d = data();
  return (
    <footer className="site-footer">
      <div>
        <h2>Tephra</h2>
        <p style={{ maxWidth: "46ch" }}>
          Impact and response modeling from public sources. No exploit code, no attack procedures:
          every break is stated as an assumption and followed to its consequences.
        </p>
        <p>
          <span className="chip chip-record">Record</span> documented and cited.{" "}
          <span className="chip chip-model">Model</span> projected, with its assumptions and
          confidence.
        </p>
        <p className="footer-privacy">
          Visits are counted with privacy-friendly analytics: no cookies, nothing stored on your
          device unless you opt out, and your IP address used only for a daily anonymous count,
          never stored. To opt out, open any page with <a href="/?ov_ignore=1">?ov_ignore=1</a>,
          which this browser then remembers.
        </p>
        <p className="mono" style={{ fontSize: 12 }}>
          data v{d.manifest.version} · {d.sources.length} sources · {d.facts.length} facts · updated{" "}
          {d.manifest.updated}
        </p>
      </div>
      <div>
        <h2>Explore</h2>
        <ul>
          {NAV.map((n) => (
            <li key={n.href}>
              <Link href={n.href}>{n.label}</Link>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2>Open</h2>
        <ul>
          {MORE.map((n) => (
            <li key={n.href}>
              <Link href={n.href}>{n.label}</Link>
            </li>
          ))}
          <li>
            <a href={REPO}>Source on GitHub</a>
          </li>
          <li>
            <a href={`${REPO}/blob/main/LICENSE`}>Code MIT, research and data CC BY 4.0</a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
