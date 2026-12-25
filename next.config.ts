import type { NextConfig } from "next";
const config: NextConfig = { reactStrictMode: false, turbopack: { root: __dirname }, devIndicators: false, experimental: { agentUpgrade: false, inlineCss: true } as NextConfig["experimental"] };
export default config;
