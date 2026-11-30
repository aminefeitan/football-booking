import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable standalone output for Docker deployment
  output: "standalone",
  // Prévient les collisions de création de dossiers concurrentes sur Windows
  experimental: {
    cpus: 1,
  },
};

export default nextConfig;
