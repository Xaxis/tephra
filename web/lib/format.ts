/** Number and time formats shared by every page. */

export const pct = (x: number, digits = 0) =>
  Number.isFinite(x) ? `${(x * 100).toFixed(digits)}%` : "n/a";

/** Months as a short human duration: "3 weeks", "5 months", "2.5 years", "never". */
export function duration(months: number): string {
  if (!Number.isFinite(months)) return "never";
  if (months < 0.75) return `${Math.max(1, Math.round(months * 4.35))} wk`;
  if (months < 18) return `${Math.round(months)} mo`;
  const y = months / 12;
  return `${y < 10 ? y.toFixed(1).replace(/\.0$/, "") : Math.round(y)} yr`;
}

/** A time within the model's ten-year window, or that it falls outside it. Not "never": the model
 * cannot see past its horizon. */
export function within(months: number, horizon = 120): string {
  return Number.isFinite(months) && months <= horizon
    ? duration(months)
    : `not within ${duration(horizon)}`;
}

export function days(d: number): string {
  if (!Number.isFinite(d)) return "never";
  if (d < 1) return "same day";
  if (d < 60) return `${Math.round(d)} days`;
  return duration(d / 30.436875);
}

/** A calendar label for a month offset from the break year. */
export function calendar(year: number, month: number): string {
  const total = Math.round(month);
  const y = year + Math.floor(total / 12);
  const m = total % 12;
  return m === 0 ? String(y) : `${y} +${m}m`;
}

export const RECOVERABILITY_LABEL: Record<string, string> = {
  unaffected: "Unaffected",
  weeks: "Weeks",
  months: "Months",
  years: "Years",
  decades: "Decades",
};

export const PERMANENT_LABEL: Record<string, string> = {
  "recorded-past": "Recorded past readable",
  irreversible: "Forged actions irreversible",
};

/** Compact number: 1,234 / 12.3K / 4.5M / 2.1B. */
export function compact(x: number): string {
  const a = Math.abs(x);
  if (a >= 1e12) return `${(x / 1e12).toFixed(1).replace(/\.0$/, "")}T`;
  if (a >= 1e9) return `${(x / 1e9).toFixed(1).replace(/\.0$/, "")}B`;
  if (a >= 1e6) return `${(x / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
  if (a >= 1e4) return `${(x / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
  return x.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/** A CSS percentage from a 0..1 fraction, rounded so the server and the browser print the same value. */
export const cssPct = (u: number) => `${(u * 100).toFixed(2)}%`;
