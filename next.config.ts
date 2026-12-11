import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Fotos de NASA, servidas desde sus propios servidores (no se guardan copias, D10):
    // feed raw_images, Image Library, EPIC (Tierra) y Dial-a-Moon (Luna).
    remotePatterns: [
      { protocol: "https", hostname: "mars.nasa.gov", pathname: "/**" },
      { protocol: "https", hostname: "images-assets.nasa.gov", pathname: "/**" },
      { protocol: "https", hostname: "epic.gsfc.nasa.gov", pathname: "/archive/**" },
      { protocol: "https", hostname: "svs.gsfc.nasa.gov", pathname: "/**" },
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
