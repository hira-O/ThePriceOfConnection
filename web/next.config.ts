import type { NextConfig } from "next";

// `npm run export` writes a static site to out/ that reads the JSON in public/api (no Python server needed).
const config: NextConfig = {
  output: process.env.NEXT_OUTPUT === "export" ? "export" : undefined,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default config;
