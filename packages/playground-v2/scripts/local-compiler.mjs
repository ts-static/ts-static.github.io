// Takes the ts-static compiler and the examples of the tour from a checkout of the ts-static repository.
//
//   node scripts/local-compiler.mjs [--no-build]
//
// TS_STATIC_REPO names the checkout. By default it is the folder "TypeScript" next to this repository.
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
import { introductionPrograms } from "../src/introduction/article.ts"
import { chapters } from "../src/tour/chapters.ts"

const packageDirectory = resolve(import.meta.dirname, "..")
const repository = resolve(process.env.TS_STATIC_REPO ?? resolve(packageDirectory, "../../../TypeScript"))
const output = resolve(packageDirectory, "compiler")

if (!process.argv.includes("--no-build")) {
  const { status } = spawnSync("npx", ["hereby", "build:api", "build:wasip1"], { cwd: repository, stdio: "inherit" })
  if (status !== 0) process.exit(status ?? 1)
}

await rm(output, { force: true, recursive: true })
await mkdir(output, { recursive: true })

// The API keeps the layout of its package, because its files import each other by relative paths.
const api = resolve(repository, "packages/typescript")
for (const path of ["dist", "enums", "lib/getExePath.js"]) {
  await cp(resolve(api, path), resolve(output, "api", path), {
    recursive: true,
    filter: source => !/\.(?:map|d\.ts|d\.cts|tsbuildinfo)$/.test(source),
  })
}

const libraries = resolve(repository, "tsc/internal/bundled/libs")
const libraryNames = (await readdir(libraries)).filter(name => /^lib(?:\..+)?\.d\.ts$/.test(name))
const assets = {}
for (const [path, source] of [
  ["tsc.wasm", resolve(repository, "packages/typescript-wasip1-wasm/lib/tsc.wasm")],
  ["tsconfig.schema.json", resolve(api, "schemas/tsconfig.schema.json")],
  ...libraryNames.map(name => [`lib/${name}`, resolve(libraries, name)]),
]) {
  const bytes = await readFile(source)
  await cp(source, resolve(output, path))
  assets[path] = { size: bytes.length, integrity: `sha256-${createHash("sha256").update(bytes).digest("base64")}` }
}
// The browser keeps the files of one version, so the version must change with the files.
const version = createHash("sha256").update(JSON.stringify(assets)).digest("hex").slice(0, 12)
// The build for hosting refuses a compiler that isn't in any commit.
const git = (...args) => spawnSync("git", args, { cwd: repository, encoding: "utf8" }).stdout.trim()
const source = {
  commit: git("rev-parse", "HEAD"),
  modified: git("status", "--porcelain", "--", "tsc", "packages", ":!tsc/testdata/baselines") !== "",
}
await writeFile(resolve(output, "manifest.json"), JSON.stringify({ version, source, assets }))

// The examples are tests of the ts-static repository. The comment at their start is about the test.
const examples = {}
for (const { example } of [...introductionPrograms, ...chapters]) {
  const text = await readFile(resolve(repository, `tsc/testdata/tests/cases/static/${example}.ts`), "utf8")
  examples[example] = text.replace(/^(?:\/\/.*\n)+\n/, "")
}
await writeFile(resolve(packageDirectory, "src/tour/examples.json"), JSON.stringify(examples, undefined, 2) + "\n")
console.log(`Copied the compiler (${version}) and ${Object.keys(examples).length} example(s) from ${repository}`)
