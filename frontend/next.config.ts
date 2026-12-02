import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Keep the hand-written AGENTS.md instead of Next's generated agent rules.
  agentRules: false,
};

export default nextConfig;
