import type { CompilerDistribution } from "./compiler-distribution"
import { fetchCompilerResource } from "./compiler-assets"

type Manifest = { version: string; assets: Record<string, { size: number; integrity: string }> }

/** Loads the ts-static compiler that is served next to the page. */
export async function loadLocalCompilerDistribution(): Promise<CompilerDistribution> {
  const base = new URL("./compiler/", import.meta.url)
  const manifest: Manifest = await fetchCompilerResource(new URL("manifest.json", base), r => r.json(), { cache: "no-cache" })
  const assets = new Map(Object.entries(manifest.assets).map(([path, data]) => [new URL(path, base).href, data]))
  const bytes = Object.values(manifest.assets).reduce((sum, { size }) => sum + size, 0)
  const at = (path: string) => new URL(path, base)
  return {
    version: manifest.version,
    sync: at("api/dist/api/sync/api.js").href,
    async: at("api/dist/api/async/api.js").href,
    ast: at("api/dist/ast/index.js").href,
    host: at("api/dist/wasm/index.js").href,
    wasm: at("tsc.wasm"),
    schema: at("tsconfig.schema.json"),
    libraries: Object.keys(manifest.assets).filter(path => path.startsWith("lib/")).map(at),
    assetBytes: bytes,
    estimatedDownloadBytes: Math.ceil(bytes * 0.25),
    assets,
  }
}
