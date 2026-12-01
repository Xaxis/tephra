import { plainText } from "../lib/prose";
import { para } from "../lib/text";
import { Inline } from "./Prose";

/**
 * A short data string rendered on the server: citations as chips and facts filled in. Inside a
 * link (a card), pass `plain` so no link is nested in another.
 */
export function T({ s, plain: flat = false }: { s: string | undefined | null; plain?: boolean }) {
  if (!s) return null;
  const p = para(s);
  return flat ? plainText(p) : <Inline p={p} />;
}
