import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  webpack(config) {
    config.module.rules.push({
      test: /\.sql$/i,
      type: 'asset/source', // Treat .sql files as raw text
    });
    return config;
  },
};

export default nextConfig;
