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
      "Each route is the type of a template string. `match` finds the first one that fits, and takes the path apart. In `GET /posts/${bigint}`, the `id` arrives as a number, so `/posts/two` is not found.",
      "`signedIn` calls the next function only if there is a user, so `user` is always a `string` there. `publish` asks for a post with a `text`, and `match` checks the JSON.",
      "One request asks for a user named `constructor`. JavaScript finds something under this name in every object, but in ts-static `cities` contains only what was put there.",
    ],
    steps: [
      {
        label: "Forget unknown pages",
        explanation: "The path can be any text, so the routes can't cover everything.",
        edits: [{ find: '        _ => ({ status: 404, body: "Not found" }),\n', replace: "" }],
        expected: { error: "No handler of this 'match' covers type 'string'." },
      },
      {
        label: "Answer with a wrong status",
        explanation: "`Response` lists every status that the application uses, so the compiler finds the mistake.",
        edits: [{ find: "{ status: 404,", replace: "{ status: 440," }],
        expected: { error: "Type '{ status: 200; body: string; } | Response | { status: 440; body: string; }' is not assignable to type 'Response'." },
      },
      {
        label: "Greet by name",
        explanation: "A new route is one more handler. It has to come before the last one, which takes every path.",
        edits: [
          {
            find: '        (_: "POST /posts")',
            replace: '        ([name]: `GET /hello/${string}`) => ({ status: 200, body: `Hello, ${name}!` }),\n        (_: "POST /posts")',
          },
          { find: 'path: "/posts/two"', replace: 'path: "/hello/Ada"' },
        ],
        expected: {
          output: [
            "GET /: 200",
            "  Welcome",
            "GET /posts/2: 200",
            "  No milk left",
            "GET /hello/Ada: 200",
            "  Hello, Ada!",
            "GET /users/constructor: 200",
            "  constructor lives in an unknown city",
            "POST /posts: 401",
            "  Who are you?",
            "POST /posts: 201",
            "  Ann wrote: Hello",
            "POST /posts: 400",
            "  A post needs a text",
          ],
        },
      },
    ],
    output: [
      "GET /: 200",
      "  Welcome",
      "GET /posts/2: 200",
      "  No milk left",
      "GET /posts/two: 404",
      "  Not found",
      "GET /users/constructor: 200",
      "  constructor lives in an unknown city",
      "POST /posts: 401",
      "  Who are you?",
      "POST /posts: 201",
      "  Ann wrote: Hello",
      "POST /posts: 400",
      "  A post needs a text",
    ],
  },
  {
    id: "config",
    title: "Reading a config",
    example: "staticTourConfig",
    introduction: [
      "The program decodes a config, checks it and describes it. The first config is right, and each of the others has a mistake.",
      "The type `Address` says that a text has a host and a port. The pattern `[host, port]` takes it apart, and `port` is already a `bigint`. `80.5` isn't one, so that text is no `Address`.",
      "`andThen` continues only after a success, so a failure in any step becomes the result.",
    ],
    steps: [
      {
        label: "Leave out the default weight",
        explanation: "The type says that a server may have no weight, so the program has to decide what to do then.",
        edits: [{ find: "weight = 1 }", replace: "weight }" }],
        expected: { error: "Argument of type 'decimal | undefined' is not assignable to parameter of type 'decimal'." },
      },
      {
        label: "Accept only secure addresses",
        explanation: "Only the type and the message change. The addresses in the configs have no `https://`, so none of them fits any more.",
        edits: [
          { find: "`${string}:${bigint}`", replace: "`https://${string}:${bigint}`" },
          { find: "such as a.example:80", replace: "such as https://a.example:80" },
        ],
        expected: {
          output: [
            "'a.example:8080' is not an address such as https://a.example:80",
            "'a.example:80.5' is not an address such as https://a.example:80",
            "'a.example:80000' is not an address such as https://a.example:80",
            "a server needs an address, and its weight must be a number",
            "a config needs a name and a list of servers",
          ],
        },
      },
    ],
    output: [
      "shop: 2 servers",
      "  port 8080 of a.example gets 75%",
      "  port 80 of b.example gets 25%",
      "'a.example:80.5' is not an address such as a.example:80",
      "the port 80000 is out of range",
      "a server needs an address, and its weight must be a number",
      "a config needs a name and a list of servers",
    ],
  },
  {
    id: "calculator",
    title: "A calculator",
    example: "staticProgramCalculator",
    introduction: [
      "This program reads a sum such as `2*(3+4)-5`, turns it into a tree and evaluates the tree.",
      "Template strings do the reading. `${bigint}${string}` is a text that starts with a whole number, and its pattern gives the number and the rest. Each function returns the `rest` that it didn't read.",
      "A mistake in the text is an ordinary result: `parse` returns `Expression | InternalError`.",
    ],
    steps: [
      {
        label: "Forget that parsing can fail",
        explanation: "The result may be an `InternalError`, which can't be evaluated. So the program has to handle it.",
        edits: [{ find: "${match(parse(text), ({ message }: InternalError) => message, e => `${evaluate(e)}`)}", replace: "${evaluate(parse(text))}" }],
        expected: { error: "Argument of type 'Expression | InternalError' is not assignable to parameter of type 'Expression'." },
      },
      {
        label: "Add an operator",
        explanation: "`calculate` doesn't know what to do with `%` yet, and the compiler says so.",
        edits: [{ find: '"+" | "-" | "*";', replace: '"+" | "-" | "*" | "%";' }],
        expected: { error: "No handler of this 'match' covers type '\"%\"'." },
      },
      {
        label: "Read the operator too",
        explanation: "`%` is the rest of a division. The parser reads it wherever it reads `*`.",
        edits: [
          { find: '"+" | "-" | "*";', replace: '"+" | "-" | "*" | "%";' },
          { find: "([rest]: `*${string}`)", replace: '([operator, rest]: `${"*" | "%"}${string}`)' },
          { find: 'operator: "*", left', replace: "operator, left" },
          { find: '(_: "*") => a * b,', replace: '(_: "*") => a * b,\n        (_: "%") => a % b,' },
          { find: '"2*-3"', replace: '"17%5*2"' },
        ],
        expected: {
          output: [
            "1+2*3 = 7",
            "2*(3+4)-5 = 9",
            "10-3-2 = 5",
            "17%5*2 = 4",
            "2*(3 = expected ')' at the end",
            "2x = unexpected 'x'",
            " = expected a number at the end",
          ],
        },
      },
    ],
    output: [
      "1+2*3 = 7",
      "2*(3+4)-5 = 9",
      "10-3-2 = 5",
      "2*-3 = -6",
      "2*(3 = expected ')' at the end",
      "2x = unexpected 'x'",
      " = expected a number at the end",
    ],
  },
  {
    id: "search-tree",
    title: "A search tree",
    example: "staticProgramSearchTree",
    introduction: [
      "`set` returns a new tree and leaves the old one as it is. The two share every part that didn't change.",
      "So `before` still has its old counts after `after` was made from it.",
      "Trees are values too, so `===` compares what they contain.",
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
          "false true",
          "[ [ { x: 2, y: 0.5 }, 'a' ], [ { x: 2, y: 1 }, 'c' ] ]",
        ] },
      },
    ],
    output: [
      "be 2, not 1, or 1, to 2",
      "be 2, do 1, not 1, or 1, to 3",
      "false true",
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
