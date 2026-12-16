import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // Old project URLs, kept working after the projects were renamed.
  async redirects() {
    return [
      { source: "/projects/fitpass-corporate-pwa", destination: "/projects/partner-web-app", permanent: true },
      { source: "/projects/fitpass-website-rendering", destination: "/projects/marketing-website-rendering", permanent: true },
      { source: "/projects/fitshop", destination: "/projects/ecommerce-store", permanent: true },
      { source: "/projects/fitfeast-webview", destination: "/projects/nutrition-coaching-webview", permanent: true },
    ]
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      // Article bodies (content/articles/*.md) are imported as plain strings.
      "*.md": {
        type: "raw",
      },
    },
  },
};

export default nextConfig;
