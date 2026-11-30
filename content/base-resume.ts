// The text of Ayush's current resume (public/resume.pdf still needs re-exporting with the Projects section). The /findjobs resume builder uses it
// as true facts and as the format to follow. Update this when the PDF changes.
// Not indexed for the public assistant: the portfolio content already covers the same facts.

export const BASE_RESUME_UPDATED_AT = "2026-12-01"

export const BASE_RESUME = `AYUSH PATHAK
Senior Frontend Engineer | React.js | Next.js | JavaScript | TypeScript
+91 7906190479 • ayushpathakhaldwani@gmail.com • linkedin.com/in/dev-ayush-pathak

PROFESSIONAL SUMMARY
Senior Frontend Engineer with 6+ years of experience building production React.js and Next.js applications. Experienced in frontend architecture, BFF/API integration, and SSR, SSG, ISR, and CSR. Focused on performance, SEO, and shipping features to production.

SKILLS
Core Frontend: React.js, Next.js, JavaScript (ES6+), TypeScript, HTML5, CSS3
React & State Management: React Hooks, Functional Components, Redux, Zustand, React Query, Context API
Architecture: Next.js App Router, Pages Router, SSR, SSG, ISR, CSR, Server Components, Server Actions, BFF
APIs & Integration: REST APIs, API Integration, gRPC, Webhooks
UI: Tailwind CSS, Material UI, Responsive Design, Reusable Components
Performance & Quality: Core Web Vitals, Lighthouse, SEO, WCAG 2.1 AA, Jest, React Testing Library
AI & Computer Vision: TensorFlow, Face Landmarks Detection
Engineering & AI Tools: Git, GitHub, CI/CD, Agile/Scrum, Claude Code, Codex, ChatGPT

WORK EXPERIENCE
Senior Frontend Engineer | FITPASS | Nov 2022 to Present
Tech: JavaScript, React.js, Next.js (Pages Router & App Router), Zustand, React Query, Tailwind CSS, Material UI
• Built fitpass.co.in on Next.js, using SSR, SSG, ISR, or CSR based on SEO and performance needs, with webhook-triggered ISR and Lighthouse scores in the 90s.
• Built a BFF layer with Next.js Route Handlers to connect backend and external services, handle common business logic, and route gRPC calls.
• Rebuilt FITSHOP, the membership platform, on the App Router using Server Components and Server Actions.
• Built Partner Studio, the web app that 20+ corporate partners open inside their own apps, and moved it to a server-first Next.js 16 architecture.
• Built a JSON-driven UI for the Nutrition Dashboard, used by 20+ dietitians to manage plans for 60,000+ users.
• Built dietitian chat and voice and video calls on Agora Chat and Agora RTC, including scheduled calls, call history, and chat history migration.
• Built a liveness verification flow using TensorFlow Face Landmarks Detection to verify users before booking, and implemented QR scanning for gym workout attendance.

Software Developer | Elite Mindz | Feb 2022 to Nov 2022
• Built QTickets, a multi-region ticket booking platform for movies, events, and sports, with seat selection, checkout, REST API integration, and the Doha Bank payment gateway.

Software Engineer | Enbake Consulting | Mar 2021 to Dec 2021
• Built LOGITRACK, an IoT dashboard for live shipment tracking, using React.js, TypeScript, and REST APIs.

Digital Media Trainee | Magic Software | Jan 2020 to Feb 2021
• Built interactive EdTech learning modules with React.js and HTML5, migrating content from Flash and improving accessibility.

PROJECTS
AI Portfolio Assistant with RAG and MCP | ayushpathak.co.in
• Built the AI assistant on my portfolio. It answers only from my published content using RAG, cites its sources, and says so when it doesn't know.
• Streams answers from Claude with a fallback model, and exposes the same content to Claude, ChatGPT, or Cursor through an MCP server.
Tech: Next.js 16, TypeScript, Vercel AI SDK, Upstash Vector, MCP, Vitest

EDUCATION
Master of Computer Applications (MCA), Graphic Era Deemed University, Dehradun, India
Bachelor of Computer Applications (BCA), Graphic Era Hill University, Bhimtal, India`
