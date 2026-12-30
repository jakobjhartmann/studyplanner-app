import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  // GitHub Pages serves the app from a folder. Empty everywhere else.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  turbopack: { root: import.meta.dirname },
};

export default config;
