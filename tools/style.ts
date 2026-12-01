/**
 * The house rules a reviewer would otherwise have to remember. Adapted from Starwright tools/style.ts.
 *
 *   1. No em dashes anywhere: copy, code, comments, docs, data. A spaced en dash used as a dash
 *      counts too. Use commas, colons, parentheses or separate sentences.
 *      Verbatim quotes ("quote" and "text" fields in data/ and research/) are exempt: a source's words
 *      are kept as it wrote them.
 *   2. No placeholder left in data: a basis, narrative or summary that still says TODO is a number
 *      or a sentence nobody has written.
 *
 *   node tools/style.ts          report and fail on any breach
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const TEXT = /\.(md|ts|tsx|mts|js|mjs|css|yaml|yml|json|html|txt|sh|svg)$/;
const SKIP = /(^|\/)(node_modules|\.next|out|pnpm-lock\.yaml)(\/|$)/;
const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
  cwd: ROOT,
  encoding: "utf8",
})
  .split("\n")
  .filter((f) => f && TEXT.test(f) && !SKIP.test(f) && f !== "tools/style.ts");

const problems: string[] = [];
const EM = new RegExp(`${String.fromCharCode(0x2014)}|\\s${String.fromCharCode(0x2013)}\\s`);
const TODO = /\bTODO\b/;
const QUOTE = /"(quote|text)":\s*"/;
for (const f of files) {
  let text: string;
  try {
    text = readFileSync(path.join(ROOT, f), "utf8");
  } catch {
    continue;
  }
  const data = f.startsWith("data/");
  const corpus = data || f.startsWith("research/");
  text.split("\n").forEach((line, i) => {
    if (EM.test(line) && !(corpus && QUOTE.test(line)))
      problems.push(`${f}:${i + 1}: em dash: ${line.trim().slice(0, 100)}`);
    if (data && TODO.test(line))
      problems.push(`${f}:${i + 1}: TODO in data: ${line.trim().slice(0, 100)}`);
  });
}

if (problems.length) {
  for (const p of problems.slice(0, Number(process.env.STYLE_SHOW ?? 60))) console.error(p);
  if (problems.length > 60) console.error(`... and ${problems.length - 60} more`);
  console.error(`style: ${problems.length} problems`);
  process.exit(1);
}
console.log(`style ok: ${files.length} files`);
