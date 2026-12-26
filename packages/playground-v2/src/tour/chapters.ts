import examples from "./examples.json" with { type: "json" }

/** A change to the example that the reader can apply with one click. */
export type Step = {
  label: string
  explanation: string
  /** Each `find` must occur exactly once in the example. */
  edits: readonly { find: string; replace: string }[]
  /** What the compiler must report, or else the lines that Node.js must print. Checked by `scripts/test-tour.mjs`. */
  expected: { error: string } | { output: readonly string[] }
}

export type Chapter = {
  id: string
  title: string
  /** The name of the test in the ts-static repository that holds the program. */
  example: string
  /** Paragraphs. Text between backticks is code. */
  introduction: readonly string[]
  steps: readonly Step[]
  output: readonly string[]
}

/** The examples of the playground: whole programs, as somebody could write them. The introduction explains the language. */
export const chapters: readonly Chapter[] = [
  {
    id: "middleware",
    title: "A web application",
    example: "staticProgramMiddleware",
    introduction: [
      "A handler is a function from a request to a response. `authenticated` and `logged` take one handler and return another that does more.",
      "The last request asks for `/constructor`. JavaScript finds something under this name in every object, but in ts-static `routes` contains only what was put there.",
    ],
    steps: [
      {
        label: "Ask for a user everywhere",
        explanation: "Wrapping the whole application takes one more call.",
        edits: [
          { find: "const app = logged(request => {", replace: "const app = logged(authenticated(request => {" },
          { find: "route(request);\n});", replace: "route(request);\n}));" },
        ],
        expected: { output: [
          "/: 401",
          "Who are you?",
          "/me: 401",
          "Who are you?",
          "/me: 200",
          "You are Ann",
          "/constructor: 401",
          "Who are you?",
        ] },
      },
    ],
    output: [
      "/: 200",
      "Welcome",
      "/me: 401",
      "Who are you?",
      "/me: 200",
      "You are Ann",
      "/constructor: 404",
      "Not found",
    ],
  },
  {
    id: "config",
    title: "Reading a config",
    example: "staticTourConfig",
    introduction: [
      "The program decodes a config, checks it and describes it. The first config is right, and each of the others has a mistake.",
      "Numbers in JSON are `decimal`, which is exact. `decodePort` turns one into a `bigint`, and refuses `80.5`.",
      "`andThen` continues only after a success, so a failure in any step becomes the result.",
    ],
    steps: [
      {
        label: "Leave out the default port",
        explanation: "The type says that a server may have no port, so the program has to decide what to do then.",
        edits: [{ find: "port = 80,", replace: "port," }],
        expected: { error: "Argument of type 'decimal | undefined' is not assignable to parameter of type 'decimal'." },
      },
      {
        label: "Check the exact number",
        explanation: "`n` is rounded, so 65535.4 would be in the range. `<` and `>` also compare two `decimal` values, and do so exactly. The numbers next to `port` become `decimal`.",
        edits: [{ find: "n < 1 || n > 65535", replace: "port < 1 || port > 65535" }],
        expected: {
          output: [
            "shop: 2 servers",
            "  a.example:8080 gets 75%",
            "  b.example:80 gets 25%",
            "the port 80.5 is not a whole number",
            "a server needs a host, and its port and weight must be numbers",
            "a config needs a name and a list of servers",
          ],
        },
      },
    ],
    output: [
      "shop: 2 servers",
      "  a.example:8080 gets 75%",
      "  b.example:80 gets 25%",
      "the port 80.5 is not a whole number",
      "a server needs a host, and its port and weight must be numbers",
      "a config needs a name and a list of servers",
    ],
  },
  {
    id: "calculator",
    title: "A calculator",
    example: "staticProgramCalculator",
    introduction: [
      "This program reads a sum such as `2*(3+4)-5`, turns it into a tree and evaluates the tree.",
      "The parser keeps no position that changes. Each function receives where to start, and returns where it stopped as `next`.",
      "A mistake in the text is an ordinary result: `parse` returns `Expression | Error`.",
    ],
    steps: [
      {
        label: "Forget that parsing can fail",
        explanation: "The result may be an `Error`, which can't be evaluated. So the program has to handle it.",
        edits: [{ find: "${match(parse(text), ({ message }: Error) => message, e => `${evaluate(e)}`)}", replace: "${evaluate(parse(text))}" }],
        expected: { error: "Argument of type 'Expression | Error' is not assignable to parameter of type 'Expression'." },
      },
      {
        label: "Shorten the check for a digit",
        explanation:
          "A condition must be true or false. TypeScript accepts `!digit`, but JavaScript treats the digit 0 like a missing one, so the number in `10-3-2` would end after its 1.",
        edits: [{ find: "return digit === undefined ?", replace: "return !digit ?" }],
        expected: {
          error:
            "A condition must be a 'boolean' when option 'static' is enabled, but this has type 'bigint | undefined'. Compare the value, as in 'v !== undefined'.",
        },
      },
    ],
    output: [
      "1+2*3 = 7",
      "2*(3+4)-5 = 9",
      "10-3-2 = 5",
      "2*(3 = expected ')' at 4",
      "2x = unexpected 'x' at 1",
      " = expected a number at 0",
    ],
  },
  {
    id: "search-tree",
    title: "A search tree",
    example: "staticProgramSearchTree",
    introduction: [
      "`set` returns a new tree and leaves the old one as it is. The two share every part that didn't change.",
      "So `before` still has its old counts after `after` was made from it.",
      "The tree works for every type of key, because its functions are told how to compare two keys.",
    ],
    steps: [
      {
        label: "Sort the other way round",
        explanation: "Only the comparison changes. The words now come out from last to first.",
        edits: [{ find: "(a, b) => a < b;", replace: "(a, b) => a > b;" }],
        expected: { output: [
          "to 2, or 1, not 1, be 2",
          "to 3, or 1, not 1, do 1, be 2",
          "[ [ { x: 2, y: 0.5 }, 'a' ], [ { x: 2, y: 1 }, 'c' ] ]",
        ] },
      },
    ],
    output: [
      "be 2, not 1, or 1, to 2",
      "be 2, do 1, not 1, or 1, to 3",
      "[ [ { x: 2, y: 0.5 }, 'a' ], [ { x: 2, y: 1 }, 'c' ] ]",
    ],
  },
]

export function exampleText(chapter: Pick<Chapter, "example">): string {
  const text: string | undefined = (examples as Record<string, string>)[chapter.example]
  if (text === undefined) throw new Error(`The example ${chapter.example} is missing. Run "pnpm compiler".`)
  return text
}

export function applyStep(chapter: Pick<Chapter, "example">, step: Step): string {
  let text = exampleText(chapter)
  for (const { find, replace } of step.edits) {
    const parts = text.split(find)
    if (parts.length !== 2) {
      throw new Error(`"${step.label}" expects this once in ${chapter.example}, not ${parts.length - 1} times:\n${find}`)
    }
    text = parts.join(replace)
  }
  return text
}
