/** The same width as in the style sheet, from which on the menu is at the left. */
const wide = matchMedia("(min-width: 1040px)")

/** Links to the sections and marks the one being read. On narrow screens, the menu is above the text and closed. */
export function createMenu(groups: readonly { title: string; sections: readonly HTMLElement[] }[]) {
  const sections = groups.flatMap(({ sections }) => sections)
  const nav = document.createElement("nav")
  nav.className = "menu"
  nav.setAttribute("aria-label", "Contents")
  const details = document.createElement("details")
  const summary = document.createElement("summary")
  summary.textContent = "Contents"
  details.append(summary)
  const links = groups.flatMap(({ title, sections }) => {
    const heading = document.createElement("p")
    heading.textContent = title
    const list = document.createElement("ul")
    details.append(heading, list)
    return sections.map(section => {
      const link = document.createElement("a")
      // Because of the <base> element, "#id" alone could lead to another page.
      link.href = `${location.pathname}${location.search}#${section.id}`
      link.textContent = section.querySelector("h3")!.textContent
      const item = document.createElement("li")
      item.append(link)
      list.append(item)
      return link
    })
  })
  nav.append(details)

  const arrange = () => (details.open = wide.matches)
  wide.addEventListener("change", arrange)
  arrange()

  const mark = () => {
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2
    const current = atEnd
      ? sections.length - 1
      : sections.filter(section => section.getBoundingClientRect().top <= innerHeight / 4).length - 1
    links.forEach((link, index) => {
      if (index === current) link.setAttribute("aria-current", "location")
      else link.removeAttribute("aria-current")
    })
  }
  addEventListener("scroll", mark, { passive: true })
  addEventListener("resize", mark)
  return nav
}
