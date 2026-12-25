import type { CompilerDistribution } from "./compiler-distribution"

/** Whether the reader has allowed downloads for good. The introduction and the playground share the answer. */
export const downloadConsentStorageKey = "ts7-playground-skip-download-warning"

export function downloadWarningSuppressed() {
  try {
    return localStorage.getItem(downloadConsentStorageKey) === "true"
  } catch {
    return false
  }
}

/** Ignores the schema of tsconfig.json: it is small, and the introduction doesn't load it. */
export async function compilerIsCached(cache: Cache | undefined, { wasm, libraries }: CompilerDistribution) {
  if (!cache) return false
  const matches = await Promise.all([wasm, ...libraries].map(url => cache.match(url)))
  return matches.every(response => response !== undefined)
}

export function formatDownloadSize({ estimatedDownloadBytes }: CompilerDistribution) {
  return `${Math.ceil(estimatedDownloadBytes / (1024 * 1024))} MiB`
}
