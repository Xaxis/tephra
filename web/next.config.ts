import path from "node:path";
import type { NextConfig } from "next";

// The workspace root holds the lockfile and data/. Naming it stops Next from guessing.
const workspaceRoot = path.join(import.meta.dirname, "..");

const CSP = [
  "default-src 'self'",
  // Next's inline bootstrap and the theme script run inline. Visits are counted by
  // overlook.technology's script, which posts to its own origin.
  `script-src 'self' 'unsafe-inline' https://overlook.technology${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://overlook.technology",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Next writes an AGENTS.md into the app on dev start; the repo keeps its own instructions.
  agentRules: false,
  turbopack: { root: workspaceRoot },
  outputFileTracingRoot: workspaceRoot,
  // The models are TypeScript source in the workspace.
  transpilePackages: ["@tephra/core"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: CSP },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/data/:file*",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
    ];
  },
};

export default nextConfig;
