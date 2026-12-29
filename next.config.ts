import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image needs a small server that runs without node_modules.
  // Locally, `next start` needs the normal output instead.
  output: process.env.BUILD_STANDALONE === "true" ? "standalone" : undefined,
  // Both options stop `next dev` from writing an AGENTS.md file into the
  // repository.
  agentRules: false,
  experimental: { agentUpgrade: false },
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
