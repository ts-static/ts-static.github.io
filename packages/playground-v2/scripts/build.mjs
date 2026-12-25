import { context } from "esbuild"
import { existsSync } from "node:fs"
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { compatibilityHtml, compatibilityPaths, playgroundPath } from "./routes.mjs"

const packageDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const websiteDirectory = resolve(packageDirectory, "../..")
// "--pages" builds a folder that any host of static files can serve, at any address, such as GitHub Pages.
const pages = process.argv.includes("--pages")
const outputDirectory = resolve(packageDirectory, pages ? "pages" : "dist")
const websitePlayDirectory = resolve(websiteDirectory, "packages/typescriptlang-org/static/play")
const websiteStaticDirectory = resolve(websitePlayDirectory, "v2")
const compatibilityDirectories = compatibilityPaths.map(path =>
  resolve(websiteDirectory, "packages/typescriptlang-org/static", path)
)
const serve = process.argv.includes("--serve")
const playgroundBase = pages ? "./" : serve ? "/" : process.env.PLAYGROUND_BASE ?? playgroundPath

const editorWorker = fileURLToPath(import.meta.resolve("monaco-editor/editor/editor.worker"))
const monacoEditorMain = fileURLToPath(import.meta.resolve("monaco-editor/editor/editor.main.js"))
const coiServiceWorker = fileURLToPath(import.meta.resolve("coi-serviceworker/coi-serviceworker.min.js"))

if (!existsSync(resolve(packageDirectory, "compiler/manifest.json"))) {
  console.error('The compiler is missing. Run "pnpm compiler" first.')
  process.exit(1)
}

if (pages) {
  const { source } = JSON.parse(await readFile(resolve(packageDirectory, "compiler/manifest.json"), "utf8"))
  if (source?.modified !== false && !process.argv.includes("--allow-modified")) {
    console.error(
      'The compiler contains changes that are not committed, or it is not known whether it does.\nCommit them and run "pnpm compiler", or add --allow-modified to publish them anyway.'
    )
    process.exit(1)
  }
}

const readHtml = async name =>
  (await readFile(resolve(packageDirectory, "src", name), "utf8")).replaceAll("__PLAYGROUND_BASE__", playgroundBase)
const indexHtml = await readHtml("index.html")
const playgroundHtml = await readHtml("playground.html")

await rm(outputDirectory, { force: true, recursive: true })
await mkdir(outputDirectory, { recursive: true })
await Promise.all([
  cp(resolve(packageDirectory, "compiler"), resolve(outputDirectory, "compiler"), { recursive: true }),
  writeFile(resolve(outputDirectory, "index.html"), indexHtml),
  writeFile(resolve(outputDirectory, "playground.html"), playgroundHtml),
  cp(coiServiceWorker, resolve(outputDirectory, "coi-serviceworker.min.js")),
])

// monaco-editor-core resolves to monaco-editor's editor entry without its
// built-in language registrations, which would compete with the tsgo LSP.
const monacoEditorCorePlugin = {
  name: "monaco-editor-core",
  setup(build) {
    build.onResolve({ filter: /^monaco-editor-core$/ }, () => ({
      path: monacoEditorMain,
      namespace: "monaco-editor-core",
    }))
    build.onLoad({ filter: /.*/, namespace: "monaco-editor-core" }, async () => ({
      contents: (await readFile(monacoEditorMain, "utf8"))
        .split("\n")
        .filter(line => !/\/languages\/|monaco-lsp-client|\bas (lsp|css|html|json|typescript) \}/.test(line))
        .join("\n"),
      loader: "js",
      resolveDir: dirname(monacoEditorMain),
    }))
  },
}

const buildContext = await context({
  absWorkingDir: packageDirectory,
  bundle: true,
  conditions: ["browser", "default"],
  entryNames: "[name]",
  entryPoints: {
    main: resolve(packageDirectory, "src/main.ts"),
    introduction: resolve(packageDirectory, "src/introduction/page.ts"),
    "introduction-editors": resolve(packageDirectory, "src/introduction/editors.ts"),
    "editor.worker": editorWorker,
    "strada.worker": resolve(packageDirectory, "src/strada.worker.ts"),
    "run.worker": resolve(packageDirectory, "src/run.worker.ts"),
    "native.worker": resolve(packageDirectory, "src/native.worker.ts"),
    "tsgo-lsp.worker": resolve(packageDirectory, "src/tsgo-lsp.worker.ts"),
  },
  format: "esm",
  loader: {
    ".ttf": "file",
    ".woff": "file",
    ".woff2": "file",
  },
  outdir: outputDirectory,
  metafile: true,
  platform: "browser",
  plugins: [monacoEditorCorePlugin],
  sourcemap: !pages,
  target: ["es2022"],
})

if (serve) {
  await buildContext.watch()
  const host = "127.0.0.1"
  const port = Number(process.env.PORT ?? 4173)
  try {
    await buildContext.serve({ host, port, servedir: outputDirectory })
  } catch (error) {
    console.error(`Could not serve on port ${port}. Is the playground already running?\n${error.message}`)
    process.exit(1)
  }
  console.log(`ts-static playground: http://${host}:${port}`)
} else {
  const result = await buildContext.rebuild()
  const compilerInputs = Object.keys(result.metafile.inputs).filter(path =>
    /node_modules\/(?:@typescript\/)?typescript(?:-wasip1-wasm)?\//.test(path)
  )
  if (compilerInputs.length) throw new Error(`Compiler implementation was bundled: ${compilerInputs.join(", ")}`)
  const monacoBuiltinInputs = Object.keys(result.metafile.inputs).filter(path =>
    /monaco-editor\/esm\/(?:vs\/languages\/features|external\/monaco-lsp-client)\//.test(path)
  )
  if (monacoBuiltinInputs.length) {
    throw new Error(`Monaco built-in language services were bundled: ${monacoBuiltinInputs.join(", ")}`)
  }
  await buildContext.dispose()
  if (pages) {
    // Without this file, GitHub Pages would run the files through Jekyll.
    await writeFile(resolve(outputDirectory, ".nojekyll"), "")
    for (const name of ["LICENSE", "LICENSE-CODE"]) {
      await cp(resolve(websiteDirectory, name), resolve(outputDirectory, name))
    }
    console.log(`Built the pages in ${outputDirectory}`)
    process.exit(0)
  }
  await rm(websitePlayDirectory, { force: true, recursive: true })
  await cp(outputDirectory, websiteStaticDirectory, { recursive: true })
  await Promise.all(
    compatibilityDirectories.map(async directory => {
      await mkdir(directory, { recursive: true })
      await writeFile(resolve(directory, "index.html"), compatibilityHtml)
    })
  )
  console.log(`Built Playground v2 in ${outputDirectory}`)
}
