// Compiles and runs every program of the tour with the compiler in "compiler", and compares it with what the tour says.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { test } from "node:test"
import { API } from "../compiler/api/dist/api/sync/api.js"
import { instantiateWasm, WasmTransport } from "../compiler/api/dist/wasm/index.js"
import { introductionPrograms } from "../src/introduction/article.ts"
import { applyStep, chapters, exampleText } from "../src/tour/chapters.ts"

const wasm = await WebAssembly.compile(await readFile(resolve(import.meta.dirname, "../compiler/tsc.wasm")))

const introduction = introductionPrograms.map(program => ({ ...program, id: program.example }))
for (const chapter of [...introduction, ...chapters]) {
  test(`${chapter.id}: example`, () => check(exampleText(chapter), chapter))
  for (const step of chapter.steps) test(`${chapter.id}: ${step.label}`, () => check(applyStep(chapter, step), step.expected))
}

async function check(text, expected) {
  const transport = new WasmTransport({ instance: await instantiateWasm(wasm), cwd: "/" })
  const api = new API({ transport })
  try {
    transport.setFile("/index.ts", text)
    transport.setFile(
      "/tsconfig.json",
      JSON.stringify({ compilerOptions: { static: true, module: "esnext", target: "esnext" }, files: ["index.ts"] })
    )
    const project = api.createSnapshot({ openProjects: ["/tsconfig.json"] }).getConfiguredProject("/tsconfig.json")
    const errors = [
      ...project.program.getProgramDiagnostics(),
      ...project.program.getGlobalDiagnostics(),
      ...project.program.getSyntacticDiagnostics(),
      ...project.program.getSemanticDiagnostics(),
    ].map(diagnostic => diagnostic.text)
    assert.deepEqual(errors, "error" in expected ? [expected.error] : [])
    if ("error" in expected) return
    assert.deepEqual(await run(project.program.emitToString().outputFiles), expected.output)
  } finally {
    api.close()
  }
}

async function run(files) {
  const directory = await mkdtemp(join(tmpdir(), "tour-"))
  try {
    await writeFile(join(directory, "package.json"), `{ "type": "module" }`)
    for (const [name, { text }] of files) {
      await mkdir(dirname(join(directory, name)), { recursive: true })
      await writeFile(join(directory, name), text)
    }
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(directory, "index.js")], { encoding: "utf8" })
    assert.equal(status, 0, stderr)
    return stdout.trimEnd().split("\n")
  } finally {
    await rm(directory, { force: true, recursive: true })
  }
}
