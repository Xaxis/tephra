/** Where the site lives and what it is called. */

/** The site's own address. tools/deploy.sh sets it to the live production domain, tephra.space once
 * its DNS answers, else the project's vercel.app address. */
export const SITE = process.env.TEPHRA_SITE ?? "https://tephra.space";
export const REPO = "https://github.com/Xaxis/tephra";
/** The site's public key for its visit counts (overlook.technology): no cookies, nothing stored on
 *  the device but an opt-out, and the IP used only for a daily anonymous count. */
export const ANALYTICS = "ws_fzs53uofhl";
export const NAME = "Tephra";
export const TAGLINE = "what falls when cryptography fails";
export const DESCRIPTION =
  "A cited, interactive map of what happens when cryptography breaks: how a failure spreads from one primitive through protocols, systems, sectors and society, and how knowledge of it travels from whoever finds it to everyone else.";

export const NAV: { href: string; label: string; hint: string }[] = [
  { href: "/field", label: "Field", hint: "Watch a break spread" },
  { href: "/channels", label: "Channels", hint: "Follow a discovery" },
  { href: "/record", label: "Record", hint: "What actually happened" },
  { href: "/compare", label: "Compare", hint: "Scenarios side by side" },
  { href: "/assets", label: "Assets", hint: "Bitcoin and digital assets" },
  { href: "/atlas", label: "Atlas", hint: "Every node and its sources" },
  { href: "/method", label: "Method", hint: "How the models work" },
];

export const MORE: { href: string; label: string }[] = [
  { href: "/sources", label: "Sources" },
  { href: "/data", label: "Data and schemas" },
  { href: "/method#guardrails", label: "Guardrails" },
];

export const repoUrl = (path: string) => `${REPO}/blob/main/${path}`;
export const editUrl = (path: string) => `${REPO}/edit/main/${path}`;

/** The home page's field plays from the break to this month, then rests. */
export const HERO_END_MONTH = 84;
