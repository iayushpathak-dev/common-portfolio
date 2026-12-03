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
  updatedAt: "2026-12-03",
  sections: {
    problem:
      "FITPASS members buy supplements, gear and goodies alongside their memberships. One product can come in many variants (flavour × size, colour × size), products can be sold alone or inside bundles, and members pay with coupons and FitCash as well as money.",
    challenge: `- A product page shows **options** (colour, size, flavour), but the backend sells **variants**. The UI has to turn any combination of picks into exactly one variant, with its own price and stock.
- The cart holds single products **and** bundles, and the same product can sit in both. Every "Add" button on every page has to know how many of that product are already in the cart.
- Prices, stock and user identity must come from the server, never from the browser.`,
    contribution: `I rebuilt FITSHOP on the App Router as its own section inside the website:

- Server-rendered catalogue: shop home, categories (with filters), collections and product pages are Server Components. Data is fetched on the server for the logged-in user and the browser gets finished HTML.
- Login handled on the server: the shop session is created and cleared on the server, and tokens never reach client code.
- Variant engine: each option type has its own picker (colour swatches, size boxes, tags). Every change finds the one variant that matches **all** selected options, then updates price, MRP, discount and stock ("Only 3 left"). Each size also shows its own price for the selected colour, so users see the price before they click.
- Smart Add button: a product with one variant goes straight to the cart. A product with several opens a variant picker (bottom sheet on mobile, modal on desktop) with a +/− stepper per variant.
- One cart for the whole shop: after every change the cart from the server is turned into a simple per-product count, so every Add button on every page shows the right number.
- Cart and checkout: totals (MRP vs selling price), coupons checked on the server, FitCash wallet redemption, address selection, then payment and an order-status page.
- Buy Now: adds the selected variant and goes straight to payment if the user already has an address. If not, it asks for one first.
- Safe actions: double taps are blocked while a cart request is running, and server-side rules (out of stock, limits) show up as clear messages instead of failing silently.`,
    architecture: `\`\`\`text
Server Components (home · category · collection · product)
   │  session read on the server
   └──► shop backend ──► HTML with prices, stock, variants

Client layout (cart state, variant picker)
   ├─ Add / +/− buttons ──► website server ──► cart
   ├─ Variant picker ──► variants loaded on demand
   └─ Cart page ──► coupon ──► FitCash ──► address ──► payment ──► order status
\`\`\``,
    decisions: `- **Server Components for anything with a price.** Prices and stock render on the server, so they are never computed or trusted on the client.
- All shop calls go through the website's own server, so user identity is added in one place and never in the browser.
- Options vs variants. The UI works with what users understand (colour, size). One matcher turns their picks into the item the backend sells.
- Normalise the cart once, read it everywhere. Keeping one simple count per product keeps every button consistent.`,
    tradeoffs: `- **Server Components** send less JavaScript and keep data access on the server, but can't use state or effects. The cart, pickers and steppers need Client Components.
- Server Actions vs a BFF route for mutations: Server Actions remove hand-written endpoints, but they are still public HTTP endpoints. A single server route keeps identity and logging in one place, at the cost of one more layer.
- Client-side cart state: instant UI updates and one source of truth for every button, but the cart must be refetched and re-normalised after each change to stay in sync with the server.
- Matching variants on the client: fast and no extra requests, but it depends on consistent option naming from the catalogue data.`,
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
