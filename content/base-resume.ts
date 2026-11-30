// The text of public/resume.pdf (Ayush's current resume). The /findjobs resume builder uses it
// as true facts and as the format to follow. Update this when the PDF changes.
// Not indexed for the public assistant: the portfolio content already covers the same facts.

export const BASE_RESUME_UPDATED_AT = "2026-12-01"

export const BASE_RESUME = `AYUSH PATHAK
Senior Frontend Engineer | React.js | Next.js | TypeScript | AI Apps
+91 7906190479 • ayushpathakhaldwani@gmail.com • linkedin.com/in/dev-ayush-pathak • ayushpathak.co.in • github.com/iayushpathak-dev

PROFESSIONAL SUMMARY
Senior Frontend Engineer with 6+ years of experience building production React.js and Next.js apps. I own frontend architecture, BFF and API layers, and the choice of SSR, SSG, ISR or CSR for each page. I care about performance, SEO and shipping. I also build AI features, including a RAG assistant with source citations on my own portfolio.

WORK EXPERIENCE
Senior Frontend Engineer | FITPASS | Nov 2022 to Present
• Built and maintain fitpass.co.in on the Next.js App Router: 200+ server-rendered routes with SEO metadata driven by the backend. Core Web Vitals pass for real users (LCP 1.6s, INP 110ms, CLS 0) and Lighthouse SEO is 100.
• Built a Backend-for-Frontend with Next.js Route Handlers that puts 200+ backend endpoints behind one API, trims legacy responses to what the UI needs, keeps keys on the server and turns website events into gRPC calls.
• Rebuilt Partner Studio, the web app 20+ corporate and insurance partners open inside their own apps, on a server-first Next.js 16 setup with server-only login (Auth.js), Server Actions and a locked-down BFF.
• Designed a config-driven funnel system and built all 20 co-branded partner membership funnels on it for employers, insurers and banks.
• Built a JSON-driven Nutrition Dashboard (about 50 routes) used by 20+ dietitians to manage 60,000+ users.
• Built dietitian chat and voice and video calls on Agora Chat and Agora RTC, with scheduled calls, call history and chat history migration.
• Built in-browser face liveness checks with TensorFlow Face Landmarks and MediaPipe, plus QR gym check-in.
• Built about 30 screens of the iOS and Android apps as web pages so they ship without an app store release, and rebuilt the Fitshop store on Server Components and Server Actions.
• Mentor two junior developers. Use Claude Code with a plan-first workflow and AI-assisted security reviews.

Software Developer | Elite Mindz | Feb 2022 to Nov 2022
• Built QTickets, a multi-region booking platform for movies, events and sports with seat selection, checkout and the Doha Bank payment gateway.

Software Engineer | Enbake Consulting | Mar 2021 to Dec 2021
• Built LOGITRACK, an IoT dashboard for live shipment tracking with React.js, TypeScript and REST APIs.

Digital Media Trainee | Magic Software | Jan 2020 to Feb 2021
• Built interactive EdTech modules in React.js and HTML5, moving content off Flash and improving accessibility.

PROJECTS
AI Portfolio Assistant with RAG and MCP | ayushpathak.co.in
• Built a RAG assistant that answers only from my published content, cites its sources and says so when it doesn't know. Streams answers from Claude with a fallback model, with rate limiting and automated tests.
• Exposed the same content through an MCP server so Claude, ChatGPT or Cursor can ask about my work.
Tech: Next.js 16, TypeScript, Vercel AI SDK, Upstash Vector, MCP, Vitest

SKILLS
Frontend: React.js, Next.js (App Router and Pages Router), TypeScript, JavaScript (ES6+), HTML5, CSS3, Tailwind CSS, Material UI
State and data: Redux, Zustand, React Query, Context API
Architecture: SSR, SSG, ISR, CSR, Server Components, Server Actions, BFF, REST, gRPC, Webhooks
Quality: Core Web Vitals, Lighthouse, SEO, WCAG 2.1 AA, Jest, React Testing Library, Vitest
AI: RAG, Embeddings and vector search, LLM streaming UIs, MCP, Vercel AI SDK, Claude Code, Codex
Tools: Git, GitHub, CI/CD, Docker, Agile/Scrum

EDUCATION
Master of Computer Applications (MCA), Graphic Era Deemed University, Dehradun, India
Bachelor of Computer Applications (BCA), Graphic Era Hill University, Bhimtal, India`
