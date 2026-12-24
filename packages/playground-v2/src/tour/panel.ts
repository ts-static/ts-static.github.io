import { applyStep, chapters, exampleText, parts, type Chapter } from "./chapters"

/** Shows the chapter `id` in `container`, or else the first one. `load` replaces the program in the editor. */
export function showTour(container: HTMLElement, id: string | undefined, load: (text: string, reset: boolean) => void) {
  let current = chapters.find(chapter => chapter.id === id) ?? chapters[0]
  const show = (chapter: Chapter) => {
    current = chapter
    container.replaceChildren()
    const list = document.createElement("nav")
    list.className = "tour-chapters"
    list.setAttribute("aria-label", "Chapters")
    for (const part of parts) {
      // Only the part with the current chapter is open, so that its text stays near the top.
      const group = document.createElement("details")
      group.open = part.chapters.includes(chapter)
      const title = document.createElement("summary")
      title.textContent = part.title
      group.append(title)
      for (const other of part.chapters) {
        const button = createButton(`${chapters.indexOf(other) + 1}. ${other.title}`, () => {
          if (other === chapter) return
          show(other)
          container.querySelector<HTMLElement>('[aria-current="page"]')?.focus()
          load(exampleText(other), true)
        })
        if (other === chapter) button.setAttribute("aria-current", "page")
        group.append(button)
      }
      list.append(group)
    }
    container.append(list)
    container.append(createElement("h2", chapter.title))
    for (const paragraph of chapter.introduction) container.append(createElement("p", paragraph))

    container.append(createElement("h3", "Try it"))
    const steps = document.createElement("ul")
    steps.className = "tour-steps"
    for (const step of chapter.steps) {
      const item = document.createElement("li")
      item.append(
        createButton(step.label, () => load(applyStep(chapter, step), false)),
        createElement("p", step.explanation)
      )
      steps.append(item)
    }
    container.append(steps)
    const reset = createButton("Restore the example", () => load(exampleText(chapter), true))
    reset.classList.add("tour-reset")
    container.append(reset)
  }
  show(current)
  return { chapterId: () => current.id }
}

function createButton(label: string, action: () => void) {
  const button = document.createElement("button")
  button.type = "button"
  button.className = "action-button"
  button.textContent = label
  button.addEventListener("click", action)
  return button
}

/** Text between backticks becomes code. */
function createElement(tag: "h2" | "h3" | "p", text: string) {
  const element = document.createElement(tag)
  text.split("`").forEach((part, index) => {
    if (index % 2 === 0) element.append(part)
    else {
      const code = document.createElement("code")
      code.textContent = part
      element.append(code)
    }
  })
  return element
}
