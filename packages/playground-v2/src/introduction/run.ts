import type { RunMessage, RunRequest } from "../run.worker"

export type RunResult = { lines: string[]; failure?: string }

const timeLimit = 5000

/** Runs a compiled program in a worker of its own, which `signal` stops. */
export function run(request: RunRequest, signal: AbortSignal): Promise<RunResult> {
  return new Promise(resolve => {
    const result: RunResult = { lines: [] }
    const worker = new Worker(new URL("./run.worker.js", import.meta.url), { type: "module" })
    const finish = (failure?: string) => {
      window.clearTimeout(timer)
      worker.terminate()
      resolve({ ...result, failure: failure ?? result.failure })
    }
    const timer = window.setTimeout(
      () => finish(`Stopped, because the program ran for more than ${timeLimit / 1000} seconds.`),
      timeLimit
    )
    signal.addEventListener("abort", () => finish(), { once: true })
    worker.addEventListener("message", ({ data }: MessageEvent<RunMessage>) => {
      if (data.done) finish()
      else if (data.log.level === "error") result.failure = data.log.text
      else result.lines.push(data.log.text)
    })
    worker.addEventListener("error", event => finish(event.message || "The program could not be started."))
    worker.postMessage(request)
  })
}
