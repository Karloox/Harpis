import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The invite code is in the address: never send it along to another site.
  headers: async () => [{ source: "/convite/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] }],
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
