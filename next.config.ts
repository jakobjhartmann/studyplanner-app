import type { NextConfig } from "next";

// No server, no database: the whole app is static files.
const nextConfig: NextConfig = { output: "export", turbopack: { root: import.meta.dirname } };

export default nextConfig;
