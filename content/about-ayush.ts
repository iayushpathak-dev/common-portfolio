// Everything Dhvani (the voice on /lets-talk) knows about Ayush as a person, in one place.
// Written in the third person, because Dhvani talks about Ayush, not as him.
//
// FACTS come from what the portfolio already publishes (lib/portfolio.ts, content/faq.ts,
// the resume). OPEN entries are things visitors ask that the portfolio doesn't say yet: leave
// `answer` empty and Dhvani says it doesn't know; fill it in (third person, one or two short
// sentences) and Dhvani starts answering. PRIVATE topics are never answered.

export type AboutEntry = {
  id: string
  question: string
  /** Other ways people ask it; they help search find the entry. */
  variants: string[]
  /** Third person, short enough to say aloud. Empty = not shared yet. */
  answer: string
}

export const ABOUT_AYUSH_UPDATED_AT = "2026-12-19"

export const ABOUT_AYUSH_FACTS: AboutEntry[] = [
  {
    id: "who",
    question: "Who is Ayush Pathak?",
    variants: ["Tell me about Ayush", "Introduce Ayush", "Who is he?", "Summary of Ayush"],
    answer:
      "Ayush Pathak is a Senior Frontend Engineer at FITPASS with 6+ years of experience building React.js and Next.js applications. He works on frontend architecture, BFF and API integration, rendering strategy and performance, and he's based in Delhi NCR, India.",
  },
  {
    id: "full-name",
    question: "What is his full name?",
    variants: ["Ayush's full name", "What is Ayush's surname?", "Last name?"],
    answer: "His full name is Ayush Pathak.",
  },
  {
    id: "location",
    question: "Where is Ayush based?",
    variants: ["Where does he live?", "Which city is he in?", "Location of Ayush", "Where does Ayush stay?"],
    answer: "Ayush is based in Delhi NCR, India.",
  },
  {
    id: "job-title",
    question: "Where does Ayush work now, and what is his job title?",
    variants: ["Where does he work?", "Which company does he work for?", "What is his designation?", "What is his role?", "What position does he hold?"],
    answer: "He's a Senior Frontend Engineer at FITPASS, since November 2022.",
  },
  {
    id: "fitpass-work",
    question: "What does Ayush do at FITPASS?",
    variants: ["His work at FITPASS", "What has he built at FITPASS?", "Responsibilities at FITPASS"],
    answer:
      "At FITPASS he works on fitpass.co.in, FITSHOP, Partner Studio, the Nutrition Dashboard, landing pages and event tracking. He designed the config-driven corporate journeys and the BFF layer, and he mentors two junior developers.",
  },
  {
    id: "career-start",
    question: "How did Ayush start his career?",
    variants: ["When did he start working?", "First job?", "His career journey", "Career story"],
    answer:
      "He started in 2020 at Magic Software, turning old Flash learning modules into React and HTML5. Then he built LOGITRACK at Enbake Consulting and QTickets at Elite Mindz, and joined FITPASS in November 2022.",
  },
  {
    id: "qtickets",
    question: "What is QTickets?",
    variants: ["QTickets project", "Ticket booking platform"],
    answer:
      "QTickets is a multi-region ticket booking platform for movies, events and sports that Ayush built at Elite Mindz, with seat selection, checkout and the Doha Bank payment gateway.",
  },
  {
    id: "logitrack",
    question: "What is LOGITRACK?",
    variants: ["Logitrack project", "IoT dashboard", "Shipment tracking dashboard"],
    answer: "LOGITRACK is an IoT dashboard for live shipment tracking that Ayush built at Enbake Consulting with React, TypeScript and REST APIs.",
  },
  {
    id: "education",
    question: "Where did Ayush study?",
    variants: ["Which college did he go to?", "What is his education?", "Which university?", "His degree?", "Qualification?"],
    answer:
      "He has an MCA from Graphic Era Deemed University in Dehradun, and a BCA from Graphic Era Hill University in Bhimtal.",
  },
  {
    id: "open-to-work",
    question: "Is Ayush open to work or looking for a new job?",
    variants: ["Is he open to work?", "Is he looking for a job?", "Is he available for hire?", "Can we hire him?"],
    answer: "Yes, he's open to full-time opportunities. The contact links are on the About page.",
  },
  {
    id: "strengths",
    question: "What are Ayush's strengths?",
    variants: ["What is he good at?", "Best skills?", "Why should I hire Ayush?", "What makes him a good engineer?", "Why hire him?"],
    answer:
      "His strength is frontend architecture that ships: a BFF layer, config-driven journeys for 20+ corporate clients, and fitpass.co.in passing Core Web Vitals. He also mentors two junior developers.",
  },
  {
    id: "values",
    question: "What does Ayush believe in as an engineer?",
    variants: ["His philosophy", "Work values", "How does he like to work?"],
    answer: "In his words: write clean code, build scalable products and always keep learning.",
  },
  {
    id: "ai-learning",
    question: "Is Ayush working on AI?",
    variants: ["What is he learning now?", "Does he do AI engineering?", "AI experience?"],
    answer:
      "He's learning AI application engineering by building real features: the RAG assistant on his site, and me, Dhvani, a voice assistant that runs fully in your browser. It's personal work, not production AI at his job.",
  },
  {
    id: "dhvani-maker",
    question: "Who built Dhvani?",
    variants: ["Who made you?", "Who created you?", "Who built this voice assistant?"],
    answer: "Ayush built me in December 2026, inside his portfolio. I run in your browser, I only answer from his work, and I cost nothing to run.",
  },
  {
    id: "contact",
    question: "How can I contact Ayush?",
    variants: ["What is his email?", "Email address?", "LinkedIn?", "GitHub?", "How do I reach him?"],
    answer:
      "Email him at ayushpathakhaldwani@gmail.com, or find him on LinkedIn as dev-ayush-pathak and on GitHub as iayushpathak-dev. The links are on the About page.",
  },
  {
    id: "phone",
    question: "What is Ayush's phone number?",
    variants: ["Mobile number?", "Can I call him?", "WhatsApp number?"],
    answer: "I don't say his number out loud. Use the WhatsApp or email link on the About page and he'll get back to you.",
  },
]

/** Questions visitors ask that the portfolio doesn't answer yet. Fill `answer` to teach Dhvani. */
export const ABOUT_AYUSH_OPEN: AboutEntry[] = [
  { id: "hometown", question: "Where is Ayush from originally?", variants: ["Hometown?", "Where was he born?", "Native place?", "Where did he grow up?"], answer: "Ayush is from Pithoragarh in Uttarakhand. His family lives in Haldwani, and he now lives and works in Delhi NCR." },
  { id: "school", question: "Where did Ayush go to school?", variants: ["Schooling?", "Which school?"], answer: "He went to school in Haldwani, at HNIC." },
  { id: "spoken-languages", question: "Which languages does Ayush speak?", variants: ["Does he speak Hindi?", "Spoken languages?", "Does he speak English?"], answer: "He speaks Hindi and English." },
  { id: "hobbies", question: "What are Ayush's hobbies?", variants: ["What does he do in his free time?", "Interests outside work?", "What does he like to do?"], answer: "In his free time he looks after his plants, pampers his pets, cooks and works out." },
  { id: "coding-start", question: "How did Ayush get into coding?", variants: ["Why did he become a developer?", "Why frontend?", "What got him into programming?"], answer: "His very first job was as a frontend developer. He kept exploring it, got better every day, and now he has 6+ years in it." },
  { id: "youtube", question: "Does Ayush have a YouTube channel?", variants: ["What is AI Made Usable?", "YouTube?", "Does he make videos?", "Content creator?"], answer: "Yes. Ayush runs a YouTube channel called AI Made Usable, where he explores AI, explains it simply and shares new tools and useful tips." },
  { id: "goals", question: "What are Ayush's goals?", variants: ["Where does he see himself in 5 years?", "Future plans?", "What does he want to do next?", "Career goals?"], answer: "In the next two to three years he wants a senior role with challenging projects, and to grow into an engineer who can design and build a whole application, frontend and backend. He's exploring the backend now." },
  { id: "weakness", question: "What is Ayush working to improve?", variants: ["What are his weaknesses?", "Weakness?", "Areas to improve?"], answer: "He's working on the backend side, so he can build whole products on his own, not only the frontend." },
  { id: "proud", question: "What is Ayush most proud of?", variants: ["Biggest achievement?", "Proudest work?", "Awards?"], answer: "He's proud that he gives everything one hundred percent, whether it's his work, his YouTube channel, this portfolio or learning something new." },
  { id: "work-style", question: "What is Ayush like as a teammate?", variants: ["How is he as a colleague?", "Personality?", "Team player?", "Working style?"], answer: "He takes his work very seriously. He likes to understand exactly what needs to be built before starting, and then he enjoys building it. Perfection comes with the work." },
  { id: "ideal-role", question: "What kind of role is Ayush looking for?", variants: ["Ideal job?", "What kind of company does he want?", "Next role?"], answer: "He wants a Product Engineer role, where he can think through, build and launch a product himself. A Senior Frontend AI Engineer or AI Frontend Lead role also fits him." },
  { id: "remote", question: "Can Ayush relocate, or does he prefer remote or hybrid?", variants: ["Does he work remote?", "Hybrid or office?", "Willing to relocate?"], answer: "He's open to remote, hybrid and relocation, with compensation that matches his experience." },
  { id: "notice", question: "What is Ayush's notice period?", variants: ["How soon can he join?", "Notice period?", "Joining time?"], answer: "His notice period is 45 days at most." },
  { id: "favourite-tech", question: "What is Ayush's favourite technology?", variants: ["Favourite framework?", "Favorite tool?", "What does he enjoy building?"], answer: "He loves frontend work, and most of all a project he can own end to end, putting everything he knows into it." },
  { id: "certifications", question: "Does Ayush have any certifications?", variants: ["Certificates?", "Courses done?"], answer: "He has certifications in Next.js, the Next.js AI toolkit, React Testing Library and Vitest." },
  { id: "fun-fact", question: "Tell me a fun fact about Ayush", variants: ["Something interesting about him?", "Fun fact?"], answer: "He built me, his own voice assistant, in a single day, and I cost nothing to run." },
]

/** Asked often, never answered: Dhvani says it's private instead of searching. */
export const ABOUT_AYUSH_PRIVATE =
  /\b(salary|ctc|how much (does he|do you) (earn|make)|earning|age|how old|birthday|date of birth|dob|married|wife|girlfriend|boyfriend|relationship|single|religion|caste|home address|family|parents|father|mother|brother|sister|kids|children)\b/i

export const PRIVATE_ANSWER = "That's private, so I don't share it. You can ask Ayush directly using the contact links on the About page."
export const NOT_SHARED_YET = "Ayush hasn't told me that yet, so I don't know."
