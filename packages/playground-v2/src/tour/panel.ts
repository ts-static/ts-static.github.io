import { applyStep, chapters, exampleText, type Chapter } from "./chapters"

/**
 * Lists the examples in `container`, and describes the one with this `id`. There is none if the program comes from elsewhere,
 * such as the introduction. `load` replaces the program in the editor.
 */
export function showTour(container: HTMLElement, id: string | undefined, load: (text: string, reset: boolean) => void) {
  let current: Chapter | undefined
  const show = (chapter: Chapter | undefined) => {
    current = chapter
    container.replaceChildren(createElement("h2", "Examples"))
    const list = document.createElement("nav")
    list.className = "tour-chapters"
    list.setAttribute("aria-label", "Examples")
    for (const other of chapters) {
      const button = createButton(other.title, () => {
        if (other === chapter) return
        show(other)
        container.querySelector<HTMLElement>('[aria-current="page"]')?.focus()
        load(exampleText(other), true)
      })
      if (other === chapter) button.setAttribute("aria-current", "page")
      list.append(button)
    }
    container.append(list)
    if (!chapter) return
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
  show(chapters.find(chapter => chapter.id === id))
  return { chapterId: () => current?.id }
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
