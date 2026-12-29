// Runs the ES modules that the compiler emitted, and sends what they print.

export type RunRequest = { entry: string; files: ReadonlyMap<string, string> }
export type RunMessage = { done: false; log: { level: "error" | "log"; text: string } } | { done: true }

const send = (message: RunMessage) => self.postMessage(message)
const urls = new Map<string, string>()

self.addEventListener("message", async (event: MessageEvent<RunRequest>) => {
  const { entry, files } = event.data
  console.log = (...values: unknown[]) => {
    // The runtime of ts-static puts this format in front of a text, so that a `%` in it has no special meaning.
    const printed = values.length > 1 && values[0] === "%s" ? values.slice(1) : values
    send({ done: false, log: { level: "log", text: printed.map(value => show(value, false)).join(" ") } })
  }
  try {
    await import(createUrl(entry, files, []))
  } catch (error) {
    send({ done: false, log: { level: "error", text: error instanceof Error ? error.message : show(error, false) } })
  }
  send({ done: true })
})

/** Modules in blobs can't import each other by relative paths, so the paths are replaced by the URLs of blobs. */
function createUrl(fileName: string, files: ReadonlyMap<string, string>, importers: readonly string[]): string {
  const known = urls.get(fileName)
  if (known !== undefined) return known
  if (importers.includes(fileName)) throw new Error("The playground can't run files that import each other in a circle.")
  const code = files.get(fileName)
  if (code === undefined) throw new Error(`There is no file ${fileName}.`)
  const linked = code.replace(
    /^((?:import|export)\b[^"'\n]*)(["'])(\.[^"'\n]*)\2/gm,
    (_, start: string, quote: string, specifier: string) => {
      const path = new URL(specifier, `file://${fileName}`).pathname
      const target = files.has(path) ? path : `${path}.js`
      return start + quote + createUrl(target, files, [...importers, fileName]) + quote
    }
  )
  const url = URL.createObjectURL(new Blob([linked], { type: "text/javascript" }))
  urls.set(fileName, url)
  return url
}

/** Node.js prefers single quotes, and uses others for text that contains them. */
function quote(text: string) {
  const escaped = JSON.stringify(text)
  if (text.includes("'")) return escaped
  return `'${escaped.slice(1, -1).replaceAll('\\"', '"')}'`
}

/** Shows a value much like Node.js does, but a `bigint` without its `n`, as it is written in ts-static. */
function show(value: unknown, nested: boolean): string {
  if (typeof value === "string") return nested ? quote(value) : value
  if (typeof value === "function") return "[Function]"
  if (Object.is(value, -0)) return "-0"
  if (typeof value !== "object" || value === null) return String(value)
  if (Array.isArray(value)) return value.length ? `[ ${value.map(item => show(item, true)).join(", ")} ]` : "[]"
  // Only the `decimal` of the runtime says how to print it.
  if (Symbol.for("nodejs.util.inspect.custom") in value) return String(value)
  const prototype = Object.getPrototypeOf(value)
  const className = prototype === null || prototype === Object.prototype ? "" : `${prototype.constructor.name} `
  const properties = Object.entries(value).map(
    ([name, item]) => `${/^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(name) ? name : JSON.stringify(name)}: ${show(item, true)}`
  )
  return className + (properties.length ? `{ ${properties.join(", ")} }` : "{}")
}
