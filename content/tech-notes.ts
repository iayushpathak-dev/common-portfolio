import type { FaqEntry } from "@/content/faq"

// Short technical notes so the assistant can answer common Next.js, React, JavaScript and
// TypeScript questions from my own words instead of saying "I don't have that".
// These are general knowledge notes, not claims about a specific project. Next.js facts were
// checked against the Next.js 16.4 docs shipped in node_modules/next/dist/docs.
// Keep the language plain: no em dashes, no semicolons in prose.

export const TECH_NOTES_UPDATED_AT = "2026-11-30"

export const TECH_NOTES: FaqEntry[] = [
  // ---------- Next.js ----------
  {
    id: "nextjs-16-whats-new",
    question: "What is new in Next.js 16?",
    variants: ["Next.js 16 features", "What changed in Next.js 16?", "Next 16 vs Next 15", "latest Next.js version changes"],
    answer:
      "The main changes in Next.js 16 are these. Turbopack is now the default bundler for both `next dev` and `next build`. Request APIs like `cookies()`, `headers()`, `params` and `searchParams` can only be used with `await` now, because the old synchronous access is removed. `middleware.ts` is renamed to `proxy.ts`. Caching moved to Cache Components with the `use cache` directive, `cacheLife` and `cacheTag` (both stable), plus new `updateTag` and `refresh` for Server Actions. Built-in React Compiler support is stable. It needs Node.js 20.9 or newer and TypeScript 5.1 or newer. I use Next.js 16.4 for this site and moved Partner Studio at FITPASS to a server-first Next.js 16 setup.",
    href: "/blog/nextjs-16-data-loading-rule",
    tags: ["Tech notes", "Next.js"],
  },
  {
    id: "nextjs-proxy-vs-middleware",
    question: "What is proxy.ts in Next.js 16 and how is it different from middleware?",
    variants: ["middleware renamed to proxy", "Next.js proxy file", "What replaced middleware in Next.js?"],
    answer:
      "In Next.js 16 the `middleware` file is renamed to `proxy` (`proxy.ts`) and the exported function should be called `proxy`. The job is the same: run code before a request is completed, for redirects, rewrites, headers or auth checks. The difference is the runtime. `proxy` always runs on Node.js and can't use the edge runtime. If you really need edge, you can keep the old `middleware` file for now, but it is deprecated. This site uses `proxy.ts` to return a real 404 for unknown blog and project slugs.",
    href: "/blog",
    tags: ["Tech notes", "Next.js"],
  },
  {
    id: "nextjs-use-cache",
    question: "How does caching work in Next.js 16 with use cache?",
    variants: ["What is use cache?", "Cache Components Next.js", "cacheLife and cacheTag", "revalidateTag vs updateTag"],
    answer:
      "With `cacheComponents: true` in `next.config.ts`, you cache work explicitly. Put the `use cache` directive at the top of an async function or component and its result is cached. Its arguments become part of the cache key. Pair it with `cacheLife` (how long it stays fresh) and `cacheTag` (a label you can expire later). After a change, `revalidateTag(tag, profile)` marks data stale so readers get the old version while it refreshes in the background, which suits blogs and catalogs. `updateTag(tag)` is for Server Actions when the user must see their own change right away. Anything not cached and not wrapped in Suspense makes the page dynamic.",
    href: "/blog/nextjs-16-data-loading-rule",
    tags: ["Tech notes", "Next.js", "Caching"],
  },
  {
    id: "nextjs-rendering-strategies",
    question: "What is the difference between SSR, SSG, ISR and CSR?",
    variants: ["SSR vs SSG vs ISR", "rendering strategies in Next.js", "When to use ISR?", "server side rendering vs static"],
    answer:
      "SSG builds the HTML once at build time, so it is the fastest and cheapest, but it is only as fresh as the last build. ISR is static too, but a page can be rebuilt after a time limit or on demand, so content updates go live without a full deploy. SSR builds the HTML on every request, which you need for personalised or always fresh pages. CSR sends a shell and renders in the browser, which is fine for dashboards behind a login but weak for SEO. At FITPASS I picked per page on fitpass.co.in: static or ISR for marketing and SEO pages, with webhook-triggered ISR so CMS changes show up without a rebuild, and SSR or CSR only where the data is per user.",
    href: "/projects/marketing-website-rendering",
    tags: ["Tech notes", "Next.js", "Rendering"],
  },
  {
    id: "nextjs-server-vs-client-components",
    question: "What is the difference between Server Components and Client Components?",
    variants: ["use client vs server components", "When should I use use client?", "React Server Components explained"],
    answer:
      "In the App Router every component is a Server Component unless the file starts with `\"use client\"`. Server Components run only on the server. They can read data directly, keep secrets on the server and send no JavaScript for themselves to the browser. Client Components are needed for state, effects, event handlers and browser APIs. A good rule is to keep pages and data loading on the server and push `\"use client\"` down to the smallest interactive piece, like a button or a filter, so the bundle stays small.",
    href: "/blog/nextjs-16-data-loading-rule",
    tags: ["Tech notes", "Next.js", "React"],
  },
  {
    id: "nextjs-server-actions-vs-route-handlers",
    question: "When should I use a Server Action and when a Route Handler?",
    variants: ["Server Actions vs API routes", "Route Handler vs Server Action", "How to load data in Next.js App Router"],
    answer:
      "My rule: read data in Server Components, change data with Server Actions, and use Route Handlers when something outside your React UI has to call you, like a webhook, a mobile app, a third-party service or a streaming endpoint. Server Actions are tied to your own forms and buttons and work with `updateTag` and `refresh`. Route Handlers are plain HTTP endpoints. I wrote a full article on this rule from my FITSHOP work.",
    href: "/blog/nextjs-16-data-loading-rule",
    tags: ["Tech notes", "Next.js"],
  },
  {
    id: "nextjs-async-params",
    question: "Why do I have to await params and cookies in Next.js 16?",
    variants: ["params is a promise Next.js", "await searchParams", "cookies() must be awaited", "sync dynamic APIs error"],
    answer:
      "Next.js 15 made `params`, `searchParams`, `cookies()`, `headers()` and `draftMode()` asynchronous but still allowed the old synchronous access with a warning. Next.js 16 removes that, so you must `await` them, for example `const { slug } = await params`. The reason is that these values only exist at request time, and making them async lets Next.js prerender everything else on the page. There is a codemod that updates most of the code for you.",
    href: "/blog",
    tags: ["Tech notes", "Next.js"],
  },
  {
    id: "nextjs-performance",
    question: "How do you improve Core Web Vitals in a Next.js site?",
    variants: ["How to improve LCP", "reduce CLS", "improve INP", "Next.js performance tips", "web performance optimisation"],
    answer:
      "For LCP, make the hero image load first (`fetchPriority=\"high\"` or `priority` on `next/image`), serve it from a CDN in a modern format and keep the HTML static where you can. For CLS, reserve space with fixed sizes or aspect ratios for images and banners, and load fonts with `next/font`. For INP, ship less JavaScript: keep components on the server, lazy load below-the-fold parts with `next/dynamic`, and avoid long tasks in click handlers. On fitpass.co.in this got real-user Core Web Vitals to pass on mobile and desktop, with LCP around 1.6 seconds and CLS at 0 on mobile.",
    href: "/projects/marketing-website-rendering",
    tags: ["Tech notes", "Next.js", "Performance"],
  },
  {
    id: "nextjs-bff",
    question: "What is a BFF (Backend for Frontend) and why use one with Next.js?",
    variants: ["backend for frontend pattern", "BFF layer Next.js route handlers", "Why put an API layer in Next.js?"],
    answer:
      "A BFF is a thin server layer owned by the frontend team that sits between the UI and the backend services. It calls several services, reshapes the responses into exactly what a page needs, keeps keys on the server and handles shared logic like auth headers and errors in one place. In Next.js you can build it with Route Handlers. I built one at FITPASS that connects REST APIs, third-party APIs and gRPC calls, so pages get clean data and the browser never sees internal endpoints.",
    href: "/projects/backend-for-frontend",
    tags: ["Tech notes", "Next.js", "Architecture"],
  },
  // ---------- React ----------
  {
    id: "react-19-whats-new",
    question: "What is new in React 19?",
    variants: ["React 19 features", "React 19.2 features", "latest React version changes", "What changed in React 19?"],
    answer:
      "React 19 added Actions (async functions in transitions and forms), with hooks around them: `useActionState` for form state, `useFormStatus` for a pending state inside a form, and `useOptimistic` for instant UI while a request runs. It added the `use` API to read a promise or context during render, `ref` as a normal prop (so `forwardRef` is rarely needed), and support for `<title>` and `<meta>` tags inside components. React 19.2 added `<Activity>` to hide UI while keeping its state and `useEffectEvent` for non-reactive logic inside effects. View Transitions are available in the React canary that the Next.js App Router uses. The React Compiler reached 1.0 and can memoize components for you.",
    href: "/blog",
    tags: ["Tech notes", "React"],
  },
  {
    id: "react-use-hook",
    question: "How does the use hook work in React 19?",
    variants: ["React use() API", "use promise in React", "use vs useContext"],
    answer:
      "`use` reads a value from a promise or a context during render. With a promise, the component suspends until it resolves, so the nearest `<Suspense>` shows a fallback, and if it rejects the nearest error boundary catches it. Unlike other hooks, you can call `use` inside `if` statements and loops. A common pattern is to start a fetch in a Server Component and pass the promise down to a Client Component that calls `use(promise)`. Don't create the promise inside the Client Component render, because a new promise on every render will suspend forever.",
    href: "/blog",
    tags: ["Tech notes", "React"],
  },
  {
    id: "react-compiler",
    question: "What is the React Compiler and do I still need useMemo and useCallback?",
    variants: ["React Compiler explained", "useMemo vs useCallback", "Is useMemo needed anymore?", "reactCompiler next.config"],
    answer:
      "The React Compiler is a build step that adds memoization for you, so components and values only recompute when their inputs change. It reached version 1.0, and in Next.js 16 you turn it on with `reactCompiler: true` (it is not on by default and makes builds a bit slower because it uses Babel). With it, most hand-written `useMemo`, `useCallback` and `React.memo` are not needed. Without it, use them only where you measured a real problem, like an expensive calculation or a child that re-renders a big list.",
    href: "/blog",
    tags: ["Tech notes", "React", "Performance"],
  },
  {
    id: "react-useeffect",
    question: "When should I use useEffect and when should I avoid it?",
    variants: ["useEffect best practices", "You might not need an effect", "useEffect dependency array", "useEffect vs useEffectEvent"],
    answer:
      "Use `useEffect` to sync with something outside React: a subscription, a timer, a browser API or a non-React widget. Avoid it for things you can compute during render, like filtering a list or deriving a full name from first and last name, and for handling user events, which belong in the event handler. Fetching data in effects is also better replaced by Server Components or a data library. Always return a cleanup function for subscriptions and timers. If an effect needs the latest value of something without re-running, React 19.2 adds `useEffectEvent` for that.",
    href: "/blog",
    tags: ["Tech notes", "React"],
  },
  {
    id: "react-state-management",
    question: "Which state management should I use in React and Next.js?",
    variants: ["Redux vs Zustand vs Context", "state management in Next.js", "Zustand with Next.js App Router", "When to use Redux?"],
    answer:
      "Start with the smallest tool. Local state with `useState` for one component, lifting state up or Context for a few components, URL search params for filters you want to share or bookmark, and a server data library (or Server Components) for data that comes from an API. Reach for Zustand or Redux Toolkit when many distant components share client state that changes often. In Next.js App Router, never keep a store as a module-level singleton on the server, because it leaks between users. Create one store per request and pass it through a provider. I wrote about that pattern with Zustand.",
    href: "/blog/zustand-nextjs-per-request-store",
    tags: ["Tech notes", "React", "Next.js"],
  },
  {
    id: "react-keys",
    question: "Why does React need keys in lists?",
    variants: ["React key prop", "Why not use index as key?", "React list rendering keys"],
    answer:
      "Keys tell React which item is which between renders, so it can keep the right state and DOM node for each item when the list is reordered, filtered or added to. Use a stable id from your data. Using the array index is only safe for a list that never changes order. Otherwise an input or a checkbox can end up showing another item's value.",
    href: "/blog",
    tags: ["Tech notes", "React"],
  },
  {
    id: "react-hydration-errors",
    question: "What causes hydration errors and how do I fix them?",
    variants: ["hydration mismatch Next.js", "Text content does not match server-rendered HTML", "fix hydration error"],
    answer:
      "Hydration errors happen when the HTML the server sent doesn't match what React renders on the first client render. Common causes are dates and random numbers, reading `window` or `localStorage` during render, browser extensions changing the DOM, and invalid HTML like a `<div>` inside a `<p>`. Fixes: render the same thing on both sides first and update in `useEffect`, move browser-only parts into a Client Component loaded with `next/dynamic` and `ssr: false`, or format dates with a fixed locale and time zone. `suppressHydrationWarning` is only for small known cases like a theme class on `<html>`.",
    href: "/blog",
    tags: ["Tech notes", "React", "Next.js"],
  },
  // ---------- JavaScript ----------
  {
    id: "js-event-loop",
    question: "How does the JavaScript event loop work?",
    variants: ["event loop explained", "microtasks vs macrotasks", "Promise vs setTimeout order", "call stack and task queue"],
    answer:
      "JavaScript runs one piece of code at a time on the call stack. When the stack is empty, the event loop first runs all microtasks (promise callbacks and `queueMicrotask`), then takes one macrotask (a `setTimeout` callback, an I/O event, a click), and in the browser it may paint between tasks. So `Promise.resolve().then(a)` runs before `setTimeout(b, 0)`. A long synchronous task blocks everything, including clicks and painting, which is why heavy work should be split up or moved to a Web Worker.",
    href: "/blog",
    tags: ["Tech notes", "JavaScript"],
  },
  {
    id: "js-closures",
    question: "What is a closure in JavaScript?",
    variants: ["closures explained", "JavaScript closure example", "lexical scope JavaScript"],
    answer:
      "A closure is a function that remembers the variables from the place where it was created, even after that outer function has finished. For example, `function counter() { let n = 0; return () => ++n }` returns a function that keeps its own private `n`. Closures power callbacks, debounce and throttle helpers, React hooks and module-private state. The classic bug is a stale closure, where a callback keeps an old value, for example in a `setInterval` inside `useEffect` with a missing dependency.",
    href: "/blog",
    tags: ["Tech notes", "JavaScript"],
  },
  {
    id: "js-var-let-const",
    question: "What is the difference between var, let and const?",
    variants: ["var vs let vs const", "hoisting JavaScript", "temporal dead zone"],
    answer:
      "`var` is function scoped and hoisted with the value `undefined`, so it leaks out of blocks like `if` and `for`. `let` and `const` are block scoped and can't be used before their line (the temporal dead zone). `const` means the variable can't be reassigned, but an object or array stored in it can still be changed. Use `const` by default, `let` when you must reassign, and avoid `var`.",
    href: "/blog",
    tags: ["Tech notes", "JavaScript"],
  },
  {
    id: "js-promises-async",
    question: "What is the difference between Promise.all, Promise.allSettled and Promise.race?",
    variants: ["async await vs promises", "Promise.all vs allSettled", "run API calls in parallel JavaScript"],
    answer:
      "`Promise.all` waits for every promise and fails as soon as one fails, so use it when you need all results. `Promise.allSettled` waits for all of them and tells you which passed and which failed, which is good for independent calls where one failure shouldn't break the page. `Promise.race` settles with whichever finishes first, often used for a timeout. `Promise.any` returns the first success. With `async`/`await`, start independent calls together and then await `Promise.all`, instead of awaiting them one after another.",
    href: "/blog",
    tags: ["Tech notes", "JavaScript"],
  },
  {
    id: "js-debounce-throttle",
    question: "What is the difference between debounce and throttle?",
    variants: ["debounce vs throttle", "debounce search input", "throttle scroll event"],
    answer:
      "Debounce waits until the calls stop for a set time and then runs once, which suits a search box where you only want to search after the user pauses typing. Throttle runs at most once every set interval while calls keep coming, which suits scroll or resize handlers. This site debounces search tracking by one second so analytics gets the final search term, not every key press.",
    href: "/blog",
    tags: ["Tech notes", "JavaScript"],
  },
  {
    id: "js-equality",
    question: "What is the difference between == and === in JavaScript?",
    variants: ["double equals vs triple equals", "loose vs strict equality"],
    answer:
      "`===` compares value and type with no conversion, so `1 === \"1\"` is false. `==` converts types first, so `1 == \"1\"` is true and `null == undefined` is true. Use `===` everywhere. The one common exception is `value == null`, which checks for both `null` and `undefined` at once.",
    href: "/blog",
    tags: ["Tech notes", "JavaScript"],
  },
  {
    id: "js-this",
    question: "How does this work in JavaScript and arrow functions?",
    variants: ["this keyword JavaScript", "arrow function vs normal function", "bind call apply"],
    answer:
      "In a normal function, `this` depends on how the function is called: the object before the dot, the value passed with `call`, `apply` or `bind`, or `undefined` in strict mode for a plain call. Arrow functions don't have their own `this`. They use the `this` of the place where they were written, which is why they are handy for callbacks inside classes. Arrow functions also have no `arguments` object and can't be used with `new`.",
    href: "/blog",
    tags: ["Tech notes", "JavaScript"],
  },
  // ---------- TypeScript ----------
  {
    id: "ts-type-vs-interface",
    question: "What is the difference between type and interface in TypeScript?",
    variants: ["type vs interface", "When to use interface?", "TypeScript type alias vs interface"],
    answer:
      "Both describe the shape of an object, and for most object types either works. An `interface` can be extended with `extends` and merged when declared twice, which libraries use to let you add fields. A `type` can describe anything, including unions (`\"saved\" | \"applied\"`), tuples, mapped and conditional types. My habit: `type` for unions and props in app code, `interface` when I expect others to extend it. Being consistent in a codebase matters more than the choice.",
    href: "/blog",
    tags: ["Tech notes", "TypeScript"],
  },
  {
    id: "ts-generics",
    question: "What are generics in TypeScript?",
    variants: ["TypeScript generics example", "generic function TypeScript", "generic React component"],
    answer:
      "Generics let one function or type work with many types while keeping them linked. `function first<T>(items: T[]): T | undefined` returns the same type that went in, so `first([1, 2])` is a `number`. You can limit them with `extends`, like `<T extends { id: string }>`. In React they are useful for components like a typed `Select<T>` or a table that takes rows of any shape.",
    href: "/blog",
    tags: ["Tech notes", "TypeScript"],
  },
  {
    id: "ts-any-unknown-never",
    question: "What is the difference between any, unknown and never?",
    variants: ["any vs unknown", "TypeScript never type", "Why avoid any?"],
    answer:
      "`any` turns type checking off for that value, so mistakes slip through. `unknown` also accepts anything, but you must check it (with `typeof`, `instanceof` or a schema like Zod) before using it, which makes it the safe choice for API responses and `catch` errors. `never` means a value that can't exist, for example a function that always throws, or the leftover case in a `switch` that proves you handled every union member.",
    href: "/blog",
    tags: ["Tech notes", "TypeScript"],
  },
  {
    id: "ts-utility-types",
    question: "What are the most useful TypeScript utility types?",
    variants: ["Partial Pick Omit Record", "TypeScript utility types list", "ReturnType Awaited"],
    answer:
      "The ones I use most: `Partial<T>` (all fields optional, for update payloads), `Required<T>`, `Pick<T, \"a\" | \"b\">` and `Omit<T, \"password\">` to take or drop fields, `Record<K, V>` for lookup objects, `ReturnType<typeof fn>` and `Awaited<T>` to reuse what a function returns, and `NonNullable<T>`. The `satisfies` operator is also handy: it checks an object against a type but keeps the exact literal types for autocomplete.",
    href: "/blog",
    tags: ["Tech notes", "TypeScript"],
  },
  {
    id: "ts-runtime-validation",
    question: "Does TypeScript validate data at runtime?",
    variants: ["TypeScript runtime type checking", "Zod with TypeScript", "validate API response TypeScript"],
    answer:
      "No. TypeScript types are removed when the code is compiled, so a wrong API response or form input can still reach your code. Validate anything from outside your code at runtime, for example with Zod: define a schema, parse the data, and get the TypeScript type from the schema with `z.infer`. This site validates every chat request with Zod before it reaches the model.",
    href: "/blog/tool-calling-and-structured-outputs",
    tags: ["Tech notes", "TypeScript"],
  },
]
