import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin/", "/findjobs", "/userquestions", "/growth", "/skill-growth"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
