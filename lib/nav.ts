import { PORTFOLIO } from "@/lib/portfolio"

const { pages } = PORTFOLIO

export type NavPage = (typeof pages)[keyof typeof pages]

/** Header links; the AI Assistant pill is rendered separately. */
export const headerLinks = [pages.home, pages.about, pages.projects, pages.experience, pages.blog, pages.dhvani]

/** Tablet icon rail. */
export const railLinks = [
  pages.home,
  pages.assistant,
  pages.about,
  pages.projects,
  pages.experience,
  pages.blog,
  pages.resume,
  pages.dhvani,
]

/** Mobile bottom bar; everything else goes in its "More" sheet. */
export const bottomLinks = [pages.home, pages.projects, pages.assistant, pages.experience]
export const moreLinks = [pages.dhvani, pages.about, pages.blog, pages.resume]

export function isActive(page: NavPage, pathname: string) {
  return page.href === "/" ? pathname === "/" : pathname.startsWith(page.href)
}

/** Link that opens the AI assistant and asks it the given question in a new chat. */
export function askAssistantHref(question: string) {
  return `${pages.assistant.href}?ask=${encodeURIComponent(question)}`
}
