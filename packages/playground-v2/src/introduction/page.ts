import type { Diagnostic } from "@typescript/typescript/sync"
import LZString from "lz-string"
import { downloadCompilerAsset } from "../compiler-assets"
import type { CompilerDistribution } from "../compiler-distribution"
import { compilerIsCached, downloadWarningSuppressed, formatDownloadSize } from "../download-consent"
import { ensureCrossOriginIsolation } from "../isolation"
import { loadLocalCompilerDistribution } from "../local-distribution"
import { NativeBackend } from "../native"
import { applyStep, exampleText } from "../tour/chapters"
import { article, type Program } from "./article"
import type { Editors } from "./editors"
import { run, type RunResult } from "./run"
import { createMenu } from "./menu"
import "./introduction.css"

const projectRoot = "/workspace"
const configFileName = `${projectRoot}/tsconfig.json`
const config = `{
  "compilerOptions": {
    "static": true,
    "module": "esnext",
    "target": "esnext"
  },
  "include": ["./src/**/*"]
}
`

/** A program on the page, with its output. */
export type Card = ReturnType<typeof createCard>

const cards: Card[] = []
let editors: Editors | undefined
let backend: NativeBackend | undefined
let failure: string | undefined
/** Starts the download. It is only set while the page waits for the reader to allow it. */
let allowDownload: (() => void) | undefined
let compileTimer = 0

const main = document.querySelector("main")!
const groups = article.map(({ title, sections }) => {
  const group = document.createElement("section")
  group.id = createId(title)
  group.append(createText("h2", title))
  const elements = sections.map(({ title, blocks }) => {
    const section = document.createElement("section")
    section.id = createId(title)
    section.append(createText("h3", title))
    for (const block of blocks) {
      if (typeof block === "string") section.append(createText("p", block))
      else {
        const card = createCard(block)
        cards.push(card)
        section.append(card.element)
      }
    }
    return section
  })
  group.append(...elements)
  main.append(group)
  return { title, sections: elements }
})
main.before(createMenu(groups))
const notice = document.createElement("div")
notice.className = "download"
notice.hidden = true
document.querySelector("body > header")!.append(notice)
void start()

function createId(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-")
}

function createCard(program: Program) {
  // Without the line break at the end, an editor shows no empty line there.
  const original = exampleText(program).trimEnd()
  let text = original
  let compiled: string | undefined
  let replace: ((text: string) => void) | undefined
  let running = new AbortController()

  const element = document.createElement("figure")
  element.className = "program"
  const editor = document.createElement("div")
  editor.className = "program-editor"
  const code = document.createElement("pre")
  showCode(code, original)
  editor.append(code)
  // Until the compiler is allowed, there is no editor. Somebody who tries to change the program learns why.
  editor.addEventListener("click", () => {
    if (!allowDownload || output.querySelector(".download-prompt")) return
    if (text === original) output.append(createDownloadPrompt())
  })

  const output = document.createElement("div")
  output.className = "program-output"
  output.setAttribute("aria-live", "polite")
  const javascript = document.createElement("pre")
  javascript.className = "program-javascript"
  javascript.hidden = true

  const explanation = document.createElement("p")
  explanation.className = "program-explanation"
  explanation.setAttribute("aria-live", "polite")
  explanation.hidden = true
  const actions = document.createElement("div")
  actions.className = "program-actions"
  const explain = (content: string) => {
    explanation.replaceChildren(...createText("p", content).childNodes)
    explanation.hidden = content === ""
  }
  for (const step of program.steps) {
    actions.append(
      createButton(step.label, () => {
        setText(applyStep(program, step).trimEnd())
        explain(step.explanation)
      })
    )
  }
  const reset = createButton("Reset", () => {
    setText(original)
    explain("")
  })
  reset.hidden = true
  const toggle = createButton("JavaScript", () => {
    javascript.hidden = !javascript.hidden
    toggle.setAttribute("aria-expanded", String(!javascript.hidden))
  })
  toggle.setAttribute("aria-expanded", "false")
  const open = document.createElement("a")
  open.textContent = "Open in playground"
  open.href = playgroundUrl(original)
  const links = document.createElement("span")
  links.className = "program-links"
  links.append(reset, toggle, open)
  actions.append(links)
  element.append(editor, output, javascript, explanation, actions)

  const showOutput = ({ lines, failure }: RunResult) => {
    output.replaceChildren()
    if (lines.length) output.append(createPre(lines.join("\n")))
    if (failure !== undefined) output.append(createPre(failure, "program-error"))
    if (!output.childNodes.length) output.append(createText("p", "The program printed nothing."))
  }
  showOutput({ lines: [...program.output] })

  function setText(next: string) {
    if (replace) replace(next)
    else {
      showCode(code, next)
      changed(next)
    }
  }

  function changed(next: string) {
    text = next
    reset.hidden = text === original
    open.href = playgroundUrl(text)
    running.abort()
    if (!backend) showWaiting()
    scheduleCompile()
  }

  /** Says why the program doesn't run yet. The output of the original stays, because it is still true. */
  function showWaiting() {
    output.querySelector(".download-prompt")?.remove()
    if (compiled === undefined) {
      javascript.textContent =
        failure ??
        (allowDownload ? "To see the JavaScript, download the compiler first." : "The compiler is still loading.")
    }
    if (text === original) return showOutput({ lines: [...program.output] })
    if (allowDownload) output.replaceChildren(createDownloadPrompt())
    else output.replaceChildren(createText("p", failure ?? "Waiting for the compiler…"))
  }
  showWaiting()

  return {
    element,
    editor,
    fileName: `${projectRoot}/src/${program.example}.ts`,
    text: () => text,
    changed,
    showWaiting,
    /** From now on, `callback` changes the text. */
    attach(callback: (text: string) => void) {
      replace = callback
    },
    async show(source: string, diagnostics: readonly Diagnostic[], files: ReadonlyMap<string, string>, entry: string) {
      if (source === compiled) return
      const first = compiled === undefined
      compiled = source
      const emitted = files.get(entry) ?? ""
      javascript.textContent = emitted.trimEnd()
      void editors?.colorize(emitted.trimEnd()).then(html => {
        if (compiled === source) javascript.innerHTML = html
      })
      editors?.showErrors(this, diagnostics)
      running.abort()
      if (diagnostics.length) {
        output.replaceChildren(
          ...diagnostics.map(({ text: message, pos }) =>
            createPre(`Line ${source.slice(0, pos).split("\n").length}: ${message}`, "program-error")
          )
        )
        return
      }
      // The page already shows the output of the original.
      if (first && source === original) return
      const { signal } = (running = new AbortController())
      const result = await run({ entry, files }, signal)
      if (!signal.aborted) showOutput(result)
    },
    fail(message: string) {
      if (text !== original) output.replaceChildren(createPre(message, "program-error"))
    },
  }
}

async function start() {
  try {
    // The language server needs an isolated page, for which this may load the page once more. Without it, the page
    // still compiles and runs programs.
    const isolated = await ensureCrossOriginIsolation().then(
      () => true,
      error => (console.warn("Hovers and completions are not available", error), false)
    )
    const distribution = await loadLocalCompilerDistribution()
    // The same name as in the playground, so that the browser loads the compiler once for both.
    const cache = await globalThis.caches
      ?.open(`ts7-playground-assets-npm-${distribution.version}`)
      .catch(() => undefined)
    if (!downloadWarningSuppressed() && !(await compilerIsCached(cache, distribution))) await askForDownload(distribution)
    const compiler = loadCompiler(distribution, cache)
    editors = (await loadEditors()).createEditors(cards)
    const { module, libraries } = await compiler
    backend = await NativeBackend.create(module, libraries, distribution)
    notice.remove()
    await compile()
    if (isolated) editors.startLanguageServer(module, libraries, configFileName, config)
  } catch (error) {
    console.error(error)
    failure = `The compiler could not be loaded: ${error instanceof Error ? error.message : String(error)}`
    notice.replaceChildren(createText("p", failure))
    notice.hidden = false
    for (const card of cards) card.showWaiting()
  }
}

/** Resolves when the reader allows the download, here or at one of the programs. */
async function askForDownload(distribution: CompilerDistribution) {
  await new Promise<void>(resolve => {
    allowDownload = resolve
    notice.replaceChildren(
      createText(
        "p",
        `To change and run the programs, your browser needs the compiler: about ${formatDownloadSize(distribution)}, ` +
          "which it keeps for later visits."
      ),
      createButton("Download the compiler", resolve)
    )
    notice.hidden = false
    for (const card of cards) card.showWaiting()
  })
  allowDownload = undefined
  const status = createText("p", "Downloading the compiler…")
  status.setAttribute("role", "status")
  notice.replaceChildren(status)
  for (const card of cards) card.showWaiting()
}

function createDownloadPrompt() {
  const prompt = document.createElement("div")
  prompt.className = "download-prompt"
  prompt.append(
    createText("p", "To change and run this program, download the compiler first."),
    createButton("Download the compiler", () => allowDownload?.())
  )
  return prompt
}

/** The editors are large, so they are loaded after the text is shown. */
async function loadEditors(): Promise<typeof import("./editors")> {
  const style = document.createElement("link")
  style.rel = "stylesheet"
  style.href = new URL("./introduction-editors.css", import.meta.url).href
  const styled = new Promise((resolve, reject) => {
    style.addEventListener("load", resolve)
    style.addEventListener("error", () => reject(new Error("The styles of the editors are missing.")))
  })
  document.head.append(style)
  const url = new URL("./introduction-editors.js", import.meta.url).href
  const [module] = await Promise.all([import(url), styled])
  return module
}

async function loadCompiler(distribution: CompilerDistribution, cache: Cache | undefined) {
  const load = (url: URL) =>
    downloadCompilerAsset(url, distribution.assets.get(url.href)!, {
      cache,
      onProgress() {},
      onSource() {},
      onRetry() {},
    })
  const [module, ...libraries] = await Promise.all([
    load(distribution.wasm).then(bytes => WebAssembly.compile(bytes)),
    ...distribution.libraries.map(async url => {
      const name = url.pathname.slice(url.pathname.lastIndexOf("/") + 1)
      return [`/${name}`, new TextDecoder().decode(await load(url))] as const
    }),
  ])
  return { module, libraries: Object.fromEntries(libraries) }
}

function scheduleCompile() {
  window.clearTimeout(compileTimer)
  compileTimer = window.setTimeout(() => void compile(), 220)
}

/** Compiles all programs as one project. In ts-static each file is a module, so they don't see each other's names. */
async function compile() {
  if (!backend) return
  const texts = new Map(cards.map(card => [card, card.text()]))
  try {
    const { diagnostics, outputFiles } = await backend.compile({
      files: { [configFileName]: config, ...Object.fromEntries([...texts].map(([card, text]) => [card.fileName, text])) },
      configFileName,
      sourceFiles: cards.map(card => card.fileName),
    })
    const files = new Map(Object.entries(outputFiles))
    for (const [card, text] of texts) {
      if (card.text() !== text) continue // It has changed again, so another compilation follows.
      const errors = new Map(
        diagnostics
          .filter(({ fileName, category }) => fileName === card.fileName && category === backend!.diagnosticCategories.Error)
          .map(diagnostic => [`${diagnostic.pos} ${diagnostic.text}`, diagnostic])
      )
      void card.show(text, [...errors.values()], files, card.fileName.replace(/\.ts$/, ".js"))
    }
  } catch (error) {
    console.error(error)
    for (const card of cards) card.fail(error instanceof Error ? error.message : String(error))
  }
}

function playgroundUrl(text: string) {
  const fileName = `${projectRoot}/src/index.ts`
  const project = { version: 2, activeFile: fileName, files: { [configFileName]: config, [fileName]: text } }
  return `./playground.html#code/v2/${LZString.compressToEncodedURIComponent(JSON.stringify(project))}`
}

function createButton(label: string, action: () => void) {
  const button = document.createElement("button")
  button.type = "button"
  button.textContent = label
  button.addEventListener("click", action)
  return button
}

/** Each line is an element of its own, which the style sheet numbers. */
function showCode(container: HTMLElement, text: string) {
  container.replaceChildren(
    ...text.split("\n").map(line => {
      const element = document.createElement("span")
      element.className = "program-line"
      element.textContent = line
      return element
    })
  )
}

function createPre(text: string, className = "") {
  const element = document.createElement("pre")
  element.className = className
  element.textContent = text
  return element
}

/** Text between backticks becomes code. */
function createText(tag: "h2" | "h3" | "p", text: string) {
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
