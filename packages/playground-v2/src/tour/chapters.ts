import examples from "./examples.json" with { type: "json" }
import { harderPrograms, programs } from "./programs.ts"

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

const square = `    | { kind: "square"; side: double };`
const triangle = `    | { kind: "square"; side: double }\n    | { kind: "triangle"; base: double; height: double };`
const only = "    ([only]: [double]) => `a list with only ${only}`,\n"
const list = "    (list: double[]) => `a list of ${list.length} numbers`,\n"

const basics: readonly Chapter[] = [
  {
    id: "conversions",
    title: "Values match their types",
    example: "staticTourConversions",
    introduction: [
      "A value that is converted to another type keeps only what that type declares. So `user` has no password, neither in its type nor at runtime.",
      "This also reaches inside lists, and applies to what functions return: `register` calls `create`, but returns only a name.",
      "Under Emit, you can see the conversions that the compiler adds.",
    ],
    steps: [
      {
        label: "Spread the user",
        explanation: "The password stays hidden. In TypeScript, `user` would still contain `\"secret\"`, and the spread would reveal it.",
        edits: [
          {
            find: "console.log(user);",
            replace: 'console.log(user);\n\nconst row = { password: "hidden", ...user };\nconsole.log(row);',
          },
        ],
        expected: {
          output: ["{ name: 'Ada' }", "{ password: 'hidden', name: 'Ada' }", "[ { name: 'Ada' }, { name: 'Bob' } ]", "{ name: 'Cleo' }"],
        },
      },
      {
        label: "Ask for the password again",
        explanation:
          "The type says that there may be a number, and there is nothing. In TypeScript, this compiles too, but `member.password` would be the text `\"secret\"`.",
        edits: [
          {
            find: "console.log(user);",
            replace: "console.log(user);\n\nconst member: { name: string; password?: double } = user;\nconsole.log(member);",
          },
        ],
        expected: {
          output: ["{ name: 'Ada' }", "{ name: 'Ada' }", "[ { name: 'Ada' }, { name: 'Bob' } ]", "{ name: 'Cleo' }"],
        },
      },
      {
        label: "Convert a type that grows",
        explanation:
          "Each `rest` holds pairs of what is before it, so `Shown<string>` contains `Shown<[string, string]>`, and so on without end. Every level drops only the `token`, so one function that calls itself converts all of them. Look for it under Emit.",
        edits: [
          {
            find: "console.log(user);",
            replace:
              'console.log(user);\n\ntype Stored<T> = { item: T; token: string; rest?: Stored<[T, T]> };\ntype Shown<T> = { item: T; rest?: Shown<[T, T]> };\nconst stored: Stored<string> = { item: "a", token: "x", rest: { item: ["b", "c"], token: "y" } };\nconst shown: Shown<string> = stored;\nconsole.log(shown);',
          },
        ],
        expected: {
          output: [
            "{ name: 'Ada' }",
            "{ item: 'a', rest: { item: [ 'b', 'c' ] } }",
            "[ { name: 'Ada' }, { name: 'Bob' } ]",
            "{ name: 'Cleo' }",
          ],
        },
      },
      {
        label: "Change only some properties",
        explanation:
          "The change has no `owner`, so the old one stays, with its password. The type of `owner` in the result is the union of both types, `{ name: string; password: string } | User`, so nothing is dropped. In TypeScript, the type would only be `User`, although the password is still there. To drop it, name the type of the result: `(…): { owner: User } => …`.",
        edits: [
          {
            find: "console.log(user);",
            replace:
              'console.log(user);\n\nconst update = (old: { owner: { name: string; password: string } }, change: { owner?: User }) => ({ ...old, ...change });\nconsole.log(update({ owner: account }, {}));',
          },
        ],
        expected: {
          output: [
            "{ name: 'Ada' }",
            "{ owner: { name: 'Ada', password: 'secret' } }",
            "[ { name: 'Ada' }, { name: 'Bob' } ]",
            "{ name: 'Cleo' }",
          ],
        },
      },
      {
        label: "Choose between two members",
        explanation:
          "A value takes the first member of a union that fits. Here, each member would drop what the other one keeps, so this is an error. To choose the phone, write `const phone: { phone: string } = both;` and use `phone`. TypeScript accepts the program and keeps both properties.",
        edits: [
          {
            find: "console.log(user);",
            replace:
              'console.log(user);\n\nconst both = { email: "ada@example.com", phone: "0316 1234" };\nconst contact: { email: string } | { phone: string } = both;\nconsole.log(contact);',
          },
        ],
        expected: {
          error:
            "A value of type '{ email: string; phone: string; }' would become member '{ email: string; }' of this union and lose 'phone', which the later member '{ phone: string; }' keeps. Give it type '{ phone: string; }' first, or write '{ phone: string; }' before '{ email: string; }'.",
        },
      },
      {
        label: "Leave out what is undefined",
        explanation:
          "An optional property accepts `undefined`, and is left out then. So the spread keeps the name `\"guest\"`. In TypeScript, it would be replaced by `undefined`.",
        edits: [
          {
            find: "console.log(user);",
            replace:
              'console.log(user);\n\nconst rename = (name: string | undefined): { name?: string } => ({ name });\nconsole.log({ name: "guest", ...rename("Eve") }, { name: "guest", ...rename(undefined) });',
          },
        ],
        expected: {
          output: [
            "{ name: 'Ada' }",
            "{ name: 'Eve' } { name: 'guest' }",
            "[ { name: 'Ada' }, { name: 'Bob' } ]",
            "{ name: 'Cleo' }",
          ],
        },
      },
      {
        label: "Declare the password",
        explanation: "Now `User` mentions the password, so it is kept. Nothing would be dropped, so the conversions disappear from Emit.",
        edits: [{ find: "type User = { name: string }", replace: "type User = { name: string; password: string }" }],
        expected: {
          output: [
            "{ name: 'Ada', password: 'secret' }",
            "[",
            "  { name: 'Ada', password: 'secret' },",
            "  { name: 'Bob', password: '1234' }",
            "]",
            "{ name: 'Cleo', password: 'changeme' }",
          ],
        },
      },
    ],
    output: ["{ name: 'Ada' }", "[ { name: 'Ada' }, { name: 'Bob' } ]", "{ name: 'Cleo' }"],
  },
  {
    id: "dictionaries",
    title: "Dictionaries know their keys",
    example: "staticTourDictionaries",
    introduction: [
      "`Settings` is a dictionary: it can have any keys. `connect` needs an object that certainly has a `host`.",
      "In `start`, the check for `settings.host` makes the key known, so `settings` can be passed on.",
      "`complete` fills in defaults. Its result is a dictionary that certainly has the keys `host` and `port`.",
      "`get` reads any key of any object. An object like `defaults` has what its type says, but a dictionary may have nothing under a key.",
    ],
    steps: [
      {
        label: "Forget the check",
        explanation: "Without it, nobody knows whether there is a `host`.",
        edits: [{ find: 'settings.host !== undefined ? connect(settings) : "no host"', replace: "connect(settings)" }],
        expected: { error: "Argument of type 'Settings' is not assignable to parameter of type '{ host: string; }'." },
      },
      {
        label: "Use a number for the port",
        explanation:
          "The settings can replace the default port by a text, so the port is one or the other. TypeScript would say that it is always a number.",
        edits: [
          { find: 'port: "80" };', replace: "port: 80 };" },
          { find: 'console.log(connect(complete({ port: "8080" })));', replace: "const port: bigint = complete({}).port;" },
        ],
        expected: { error: "Type 'string | bigint' is not assignable to type 'bigint'." },
      },
      {
        label: "Expect a user",
        explanation: "The type `T[K]` includes `undefined` for a dictionary. TypeScript would say that the user is always a text.",
        edits: [{ find: "const user: string | undefined =", replace: "const user: string =" }],
        expected: { error: "Type 'string | undefined' is not assignable to type 'string'." },
      },
      {
        label: "Read a price",
        explanation:
          "The key `shipping` always has the value `5`, a `bigint`. If `get` only knows that the key is some text, it can find any price, so it gives a `double`. In TypeScript, all numbers are doubles.",
        edits: [
          {
            find: "console.log(host, user);",
            replace:
              'console.log(host, user);\n\ntype Prices = { shipping: 5; [item: string]: double };\nconst prices: Prices = { shipping: 5, tea: 2.5 };\nconst item: string = "shipping";\nconsole.log(get(prices, "shipping"), get(prices, item));',
          },
        ],
        expected: {
          output: [
            "connected to example.org",
            "no host",
            "connected to localhost",
            "{ host: 'localhost', port: '8080', user: 'ada' }",
            "localhost undefined",
            "5n 5",
          ],
        },
      },
      {
        label: "Leave out a setting",
        explanation: "`rest` has all settings except one. Its type is still `Settings`, because a dictionary may have nothing under any key.",
        edits: [
          {
            find: "console.log(host, user);",
            replace:
              'console.log(host, user);\n\nconst without = (settings: Settings, key: string): Settings => {\n    const { [key]: _, ...rest } = settings;\n    return rest;\n};\nconsole.log(without({ port: "8080", user: "ada" }, "port"));',
          },
        ],
        expected: {
          output: [
            "connected to example.org",
            "no host",
            "connected to localhost",
            "{ host: 'localhost', port: '8080', user: 'ada' }",
            "localhost undefined",
            "{ user: 'ada' }",
          ],
        },
      },
      {
        label: "Return the exact host",
        explanation:
          "`T` can have a smaller type for `host`, such as `\"localhost\"`. But `server.host` has the type that the constraint declares, which is `string`. A function that keeps the exact type names it: `<H extends string>(server: { host: H }): H => server.host`.",
        edits: [
          {
            find: "console.log(host, user);",
            replace:
              'console.log(host, user);\n\nconst getHost = <T extends { host: string }>(server: T): T["host"] => server.host;',
          },
        ],
        expected: { error: "Type 'string' is not assignable to type 'T[\"host\"]'." },
      },
      {
        label: "Leave out one of the defaults",
        explanation:
          "`defaults` isn't a dictionary: it always has a `host` and a `port`. Only one of the two is left out, but the type of `rest` can't say which. TypeScript would say that both are gone. A fixed key such as `host` works.",
        edits: [
          {
            find: "console.log(host, user);",
            replace:
              'console.log(host, user);\n\nconst without = (key: "host" | "port") => {\n    const { [key]: _, ...rest } = defaults;\n    return rest;\n};\nconsole.log(without("port"));',
          },
        ],
        expected: {
          error:
            "A rest element cannot be used next to a computed key when option 'static' is enabled, unless the type of the key is a single literal or the value is a dictionary whose type is known. The type '\"host\" | \"port\"' does not say which property is left out.",
        },
      },
    ],
    output: ["connected to example.org", "no host", "connected to localhost", "{ host: 'localhost', port: '8080', user: 'ada' }", "localhost undefined"],
  },
  {
    id: "match",
    title: "Choose with match",
    example: "staticTourMatch",
    introduction: [
      "`match` calls the first handler whose parameter fits the value, and returns its result.",
      "In `area`, a handler picks a shape by the property it names. In `describe`, it picks values by their type, and the last handler takes whatever is left.",
      "Every possible value needs a handler, so a program that forgets one doesn't compile.",
    ],
    steps: [
      {
        label: "Add a triangle",
        explanation: "The compiler names the shape that no handler covers.",
        edits: [{ find: square, replace: triangle }],
        expected: { error: "No handler of this 'match' covers type '{ kind: \"triangle\"; base: double; height: double; }'." },
      },
      {
        label: "Handle the triangle",
        explanation: "With a third handler, the program compiles again.",
        edits: [
          { find: square, replace: triangle },
          { find: "    ({ side }) => side * side);", replace: "    ({ side }) => side * side,\n    ({ base, height }) => base * height / 2.0);" },
          {
            find: `console.log(area({ kind: "square", side: 3.0 }));`,
            replace: `console.log(area({ kind: "square", side: 3.0 }));\nconsole.log(area({ kind: "triangle", base: 4.0, height: 3.0 }));`,
          },
        ],
        expected: {
          output: ["12.56", "9", "6", 'the text "hello"', "a list with only 1.5", "a list of 3 numbers", "the number 0.5"],
        },
      },
      {
        label: "Swap the list handlers",
        explanation: "Order matters. The first handler now takes every list, so the one for a single number can never be reached.",
        edits: [{ find: only + list, replace: list + only }],
        expected: {
          error:
            "This handler can never be reached, because the value has type 'double' here, which never fits type '[double]'.",
        },
      },
    ],
    output: ["12.56", "9", 'the text "hello"', "a list with only 1.5", "a list of 3 numbers", "the number 0.5"],
  },
]

/** The parts of the tour, in the order in which it shows them. */
export const parts: readonly { title: string; chapters: readonly Chapter[] }[] = [
  { title: "The language", chapters: basics },
  { title: "Programs", chapters: programs },
  { title: "Harder programs", chapters: harderPrograms },
]

export const chapters: readonly Chapter[] = parts.flatMap(part => part.chapters)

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
