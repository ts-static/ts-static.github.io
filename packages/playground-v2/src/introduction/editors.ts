import type { Diagnostic } from "@typescript/typescript/sync"
import { configureEditorTouchScroll } from "../editor-touch-scroll"
import { monaco, registerPlaygroundLanguages, startTsgoLsp } from "../tsgo-lsp"
import type { Card } from "./page"

;(self as typeof self & { MonacoEnvironment: { getWorker(): Worker } }).MonacoEnvironment = {
  getWorker: () => new Worker(new URL("./editor.worker.js", import.meta.url), { type: "module" }),
}

const dark = matchMedia("(prefers-color-scheme: dark)")
const narrow = matchMedia("(max-width: 700px)")

/** Puts an editor into each card when it comes near the visible part of the page. */
export function createEditors(cards: readonly Card[]) {
  registerPlaygroundLanguages()
  defineTheme()
  dark.addEventListener("change", defineTheme)

  // The language server needs every program, also those whose editors don't exist yet.
  const models = new Map(
    cards.map(card => {
      const model = monaco.editor.createModel(card.text(), "typescript", monaco.Uri.file(card.fileName))
      model.onDidChangeContent(() => card.changed(model.getValue()))
      card.attach(text => {
        model.pushStackElement()
        model.pushEditOperations([], [{ range: model.getFullModelRange(), text }], () => null)
        model.pushStackElement()
      })
      return [card, model] as const
    })
  )
  const cardOf = new Map(cards.map(card => [card.editor as Element, card]))
  const observer = new IntersectionObserver(
    entries => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue
        observer.unobserve(target)
        createEditor(target as HTMLElement, models.get(cardOf.get(target)!)!)
      }
    },
    { rootMargin: "600px 0px" }
  )
  for (const card of cards) observer.observe(card.editor)

  let serverReady = false
  return {
    /** Adds hovers, completions and errors. Needs an isolated page. */
    startLanguageServer(module: WebAssembly.Module, libraries: Record<string, string>, configFileName: string, config: string) {
      const isProgram = (model: monaco.editor.ITextModel) => [...models.values()].includes(model)
      const server = startTsgoLsp({
        configFileName,
        effectiveConfigText: config,
        libraries,
        models: [...models.values()],
        module,
        shouldHandleDiagnostics: isProgram,
        readPackageFile: () => undefined,
        onPackageModel: () => {},
        onError: message => {
          serverReady = false
          console.error("The language server failed", message)
        },
        onStatus: status => {
          if (status !== "ready" || serverReady) return
          serverReady = true
          for (const model of models.values()) monaco.editor.setModelMarkers(model, "compiler", [])
          server.refreshDiagnostics()
        },
      })
    },
    /** Underlines the errors of the compiler, as long as no language server does. */
    showErrors(card: Card, diagnostics: readonly Diagnostic[]) {
      if (serverReady) return
      const model = models.get(card)!
      const markers = diagnostics.map(({ pos, end, text }) => {
        const from = model.getPositionAt(pos)
        const to = model.getPositionAt(Math.max(pos + 1, end))
        return {
          message: text,
          severity: monaco.MarkerSeverity.Error,
          startLineNumber: from.lineNumber,
          startColumn: from.column,
          endLineNumber: to.lineNumber,
          endColumn: to.column,
        }
      })
      monaco.editor.setModelMarkers(model, "compiler", markers)
    },
    colorize: (code: string) => monaco.editor.colorize(code, "javascript", { tabSize: 4 }),
  }
}

export type Editors = ReturnType<typeof createEditors>

function createEditor(container: HTMLElement, model: monaco.editor.ITextModel) {
  const { fontSize, lineHeight, paddingTop } = getComputedStyle(container.querySelector("pre")!)
  container.replaceChildren()
  const editor = monaco.editor.create(container, {
    ariaLabel: "Program",
    automaticLayout: true,
    fixedOverflowWidgets: true,
    folding: false,
    fontFamily: "Hack, monospace",
    fontSize: parseFloat(fontSize),
    glyphMargin: false,
    guides: { indentation: false },
    lineDecorationsWidth: parseFloat(getComputedStyle(container).getPropertyValue("--code-inset")),
    lineHeight: parseFloat(lineHeight),
    lineNumbers: "on",
    // The same as --line-number-width in the style sheet.
    lineNumbersMinChars: 3,
    minimap: { enabled: false },
    model,
    overviewRulerLanes: 0,
    padding: { top: parseFloat(paddingTop), bottom: parseFloat(paddingTop) },
    renderLineHighlight: "none",
    // The editor is as high as its program, so that only the page scrolls.
    scrollbar: { vertical: "hidden", verticalScrollbarSize: 0, alwaysConsumeMouseWheel: false },
    scrollBeyondLastColumn: 0,
    scrollBeyondLastLine: false,
    "semanticHighlighting.enabled": true,
    // Otherwise, somebody who moves through the page with the Tab key can't leave the first editor.
    tabFocusMode: true,
    tabSize: 4,
    theme: "introduction",
  })
  const fit = () => {
    container.style.height = `${editor.getContentHeight()}px`
    editor.layout()
  }
  editor.onDidContentSizeChange(fit)
  fit()
  const wrap = () => editor.updateOptions({ wordWrap: narrow.matches ? "on" : "off" })
  narrow.addEventListener("change", wrap)
  wrap()
  configureEditorTouchScroll(editor, narrow)
}

function defineTheme() {
  monaco.editor.defineTheme("introduction", {
    base: dark.matches ? "vs-dark" : "vs",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": dark.matches ? "#1e1e1e" : "#fafafa",
      "editorLineNumber.foreground": dark.matches ? "#b7b7b7" : "#5f6368",
      // Otherwise, line 1 stands out in every editor that nobody has clicked.
      "editorLineNumber.activeForeground": dark.matches ? "#b7b7b7" : "#5f6368",
    },
  })
  monaco.editor.setTheme("introduction")
}
