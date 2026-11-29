import type { Metadata } from "next"

import { PORTFOLIO } from "@/lib/portfolio"
import { absoluteUrl } from "@/lib/site"

/** Title, description, canonical URL and Open Graph/Twitter tags for one page. */
export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  publishedTime,
  modifiedTime,
  noIndex = false,
}: {
  title: string
  description: string
  path: string
  type?: "website" | "article" | "profile"
  publishedTime?: string
  modifiedTime?: string
  noIndex?: boolean
}): Metadata {
  const url = absoluteUrl(path)
  const image = { url: absoluteUrl("/opengraph-image"), width: 1200, height: 630, alt: `${PORTFOLIO.profile.name}, Senior Frontend Engineer` }
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: PORTFOLIO.profile.name,
      locale: "en_IN",
      type,
      images: [image],
      ...(type === "article" ? { publishedTime, modifiedTime, authors: [PORTFOLIO.profile.name] } : {}),
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  }
}

/** Serialises JSON-LD safely for a <script> tag (escapes "<" so content can't close the tag). */
export function jsonLd(data: object) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") }
}
