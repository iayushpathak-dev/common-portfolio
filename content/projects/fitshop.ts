import type { Project } from "@/content/types"

export const fitshop: Project = {
  id: "project-fitshop",
  slug: "fitshop",
  contentType: "project",
  title: "Fitshop",
  aka: "FITSHOP e-commerce",
  summary:
    "FITPASS's in-house fitness store on the Next.js App Router: server-rendered catalogue, a variant engine that maps option picks (colour, size, flavour) to the right SKU, a shared cart that merges single products and bundles, coupons, FitCash and one-tap Buy Now.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "FITPASS",
  period: "Nov 2022 to Present",
  categories: ["Web App", "Architecture"],
  tags: ["Next.js App Router", "E-commerce", "Server Components", "Server Actions", "Product Variants", "Cart"],
  stack: ["Next.js App Router", "React Server Components", "Server Actions", "React Context", "Route Handlers", "Tailwind CSS"],
  visual: { kind: "icon", icon: "shopping-bag" },
  updatedAt: "2026-11-23",
  sections: {
    problem:
      "FITPASS members buy supplements, gear and goodies alongside their memberships. One product can come in many variants (flavour × size, colour × size), products can be sold alone or inside bundles, and members pay with coupons and FitCash as well as money.",
    challenge: `- A product page shows **options** (colour, size, flavour), but the backend sells **variants**. Any combination of picks has to turn into exactly one variant, with its own price and stock.
- The cart holds single products **and** bundles, and the same product can sit in both. Every "Add" button on every page has to know how many of that product are already in the cart.
- Prices and stock must always come from the server, never from the browser.`,
    contribution: `I rebuilt FITSHOP on the Next.js App Router inside the website:

- Server-rendered catalogue: shop home, categories with filters, collections and product pages render on the server, so prices and stock always come from the backend.
- Product options: shoppers pick colour, size or flavour, and the page shows the matching price and stock straight away ("Only 3 left"). Each size also shows its price for the chosen colour before you tap it.
- Quick add: products with one option go straight to the cart. Products with several open a small picker (bottom sheet on mobile, modal on desktop).
- One cart for everything: single products and bundles share the same cart, and every Add button on every page shows the right count.
- Checkout: price breakdown, coupons, FitCash, address selection, payment and an order-status page.
- Buy Now: skips the cart and goes straight to payment when the user already has an address.
- No double orders: extra taps are ignored while a cart update is in progress, and problems like "out of stock" show up as clear messages.`,
    architecture: `\`\`\`text
Server-rendered pages (home · category · collection · product)
   └──► shop APIs ──► prices, stock, options

Client side (cart, option picker)
   ├─ Add / quantity buttons ──► BFF ──► cart
   └─ Cart ──► coupons · FitCash · address ──► payment ──► order status
\`\`\``,
    decisions: `- **Anything with a price renders on the server.** Prices are never worked out or trusted in the browser.
- Shoppers pick options, the backend sells products. One piece of logic turns their choices (colour, size) into the exact product the backend knows.
- One cart state for the whole shop, so every button stays in sync.`,
    tradeoffs: `- **Server Components** send less JavaScript and keep data access on the server, but can't hold state. The cart, pickers and steppers need Client Components.
- Client-side cart state: instant UI updates and one source of truth for every button, but the cart has to be refreshed after each change to stay in sync with the server.
- Matching options in the browser: fast with no extra requests, but it depends on consistent option names in the catalogue data.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [
    "Why FITSHOP was rebuilt (what was wrong with the previous version?).",
    "Any outcomes (orders, conversion, performance) you can share.",
  ],
}
