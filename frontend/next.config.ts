import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable standalone output only when building inside Docker
  output: process.env.DOCKER_BUILD === "true" ? "standalone" : undefined,
  // Prévient les collisions de création de dossiers concurrentes sur Windows
  experimental: {
    cpus: 1,
  },
};

export default nextConfig;
