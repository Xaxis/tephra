import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import Script from "next/script";
import type { ReactNode } from "react";
import "./globals.css";
import "./field.css";
import "./channels.css";
import "./pages.css";
import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { ANALYTICS, DESCRIPTION, NAME, SITE, TAGLINE } from "../lib/site";
import { THEME_SCRIPT } from "../lib/theme-script";

// A display serif with the sharpness of cut stone for titles, a quiet grotesque for reading and
// the interface, and its mono for every number that has to line up.
const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});
const sans = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

// The commit this page was built from. tools/deploy.sh sets it and then looks for it on the live
// page, which is how a deploy proves the URL serves the new build and not an old one.
const build = process.env.TEPHRA_BUILD ?? process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "dev";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: `${NAME}: ${TAGLINE}`, template: `%s · ${NAME}` },
  description: DESCRIPTION,
  applicationName: NAME,
  openGraph: {
    type: "website",
    siteName: NAME,
    title: `${NAME}: ${TAGLINE}`,
    description: DESCRIPTION,
    url: SITE,
  },
  twitter: { card: "summary_large_image" },
  other: { "tephra-build": build },
};

export const viewport: Viewport = {
  colorScheme: "dark light",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2eee6" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0b0d" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${sans.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <Script id="theme" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <Script
          src="https://overlook.technology/s.js"
          data-site={ANALYTICS}
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
