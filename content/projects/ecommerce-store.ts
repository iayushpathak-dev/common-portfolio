import type { Project } from "@/content/types"

export const ecommerceStore: Project = {
  id: "project-ecommerce-store",
  slug: "ecommerce-store",
  contentType: "project",
  title: "Fitness E-commerce Store",
  aka: "In-house online store",
  summary:
    "An in-house online store built on the Next.js App Router, with product variants (size, colour, flavour), a shared cart for single items and bundles, coupons and quick checkout.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "Professional work",
  categories: ["Web App", "Architecture"],
  tags: ["Next.js App Router", "E-commerce", "Server Components", "Server Actions", "Product Variants", "Cart"],
  stack: ["Next.js App Router", "React Server Components", "Server Actions", "React Context", "Route Handlers", "Tailwind CSS"],
  visual: { kind: "icon", icon: "shopping-bag" },
  updatedAt: "2026-12-12",
  sections: {
    problem: `Members wanted to buy supplements and fitness gear alongside their membership. Products come in many variants and can be sold alone or in bundles.`,
    challenge: `Users pick options like colour and size, but the backend sells exact variants. The UI had to turn any combination of choices into the right product, price and stock, and keep the cart count correct everywhere.`,
    contribution: `I rebuilt the store on the Next.js App Router.

- Rendered the catalogue on the server, so pages are fast and prices always come from the server.
- Built a variant picker that turns the user's choices into the right product, with live price and stock.
- Built a cart that handles both single items and bundles and shows the right count on every button.
- Added coupons, wallet credits and a one-tap Buy Now option.`,
    architecture: null,
    decisions: `- **Prices always from the server,** never calculated in the browser.
- **Show users options, send the backend variants.** One small piece of logic converts between the two.
- **Normalise the cart once and read it everywhere,** so every button stays simple.`,
    tradeoffs: `- Server Components send less JavaScript, but interactive parts like the cart still need client code.
- Keeping cart state in the browser makes the UI feel instant, but it must be refreshed after every change.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
