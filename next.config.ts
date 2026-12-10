import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Fotos de NASA: feed raw_images (mars.nasa.gov) e Image Library (images-assets.nasa.gov).
    remotePatterns: [
      { protocol: "https", hostname: "mars.nasa.gov", pathname: "/**" },
      { protocol: "https", hostname: "images-assets.nasa.gov", pathname: "/**" },
    ],
  },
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
