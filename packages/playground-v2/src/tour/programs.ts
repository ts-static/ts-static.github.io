import type { Chapter } from "./chapters"

/** Programs that show what ts-static can do, each about a different kind of problem. */
export const programs: readonly Chapter[] = [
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
  {
    id: "queens",
    title: "Eight queens",
    example: "staticProgramQueens",
    introduction: [
      "How can eight queens stand on a chessboard so that none attacks another? The program finds every solution and draws the first.",
      "`solve` takes each solution for one row less, and adds a queen wherever it is safe.",
    ],
    steps: [
      {
        label: "Use a smaller board",
        explanation: "With six queens on six columns, only a few solutions are left.",
        edits: [{ find: "solve(8, 8)", replace: "solve(6, 6)" }],
        expected: { output: ["4n", ". . . . Q .", ". . Q . . .", "Q . . . . .", ". . . . . Q", ". . . Q . .", ". Q . . . ."] },
      },
    ],
    output: [
      "92n",
      ". . . Q . . . .",
      ". Q . . . . . .",
      ". . . . . . Q .",
      ". . Q . . . . .",
      ". . . . . Q . .",
      ". . . . . . . Q",
      ". . . . Q . . .",
      "Q . . . . . . .",
    ],
  },
  {
    id: "decoder",
    title: "Decoding JSON",
    example: "staticProgramDecoder",
    introduction: [
      "`JSON.parse` returns `Json`, which says nothing about the contents. A decoder turns it into a type of the program, or says where it doesn't fit.",
      "Decoders are functions. `list` and `field` make larger ones from smaller ones, and extend the path for the message.",
    ],
    steps: [
      {
        label: "Mix up the fields",
        explanation: "The type of a decoder follows from its parts, so the compiler knows that `name` is a text and `amount` a number.",
        edits: [{ find: "(name, amount) => ({ name, amount })", replace: "(name, amount) => ({ name: amount, amount })" }],
        expected: { error: "Type 'Decoder<{ name: double; amount: double; }>' is not assignable to type 'Decoder<Item>'." },
      },
      {
        label: "Correct the amount",
        explanation: "The second order now fits.",
        edits: [{ find: `"amount": "2"`, replace: `"amount": 2` }],
        expected: { output: [
          "{ customer: 'Ann', items: [ { name: 'tea', amount: 1.5 } ] }",
          "{",
          "  customer: 'Ann',",
          "  items: [ { name: 'tea', amount: 1.5 }, { name: 'milk', amount: 2 } ]",
          "}",
          "order.items[0]: 'name' is missing",
          "order.customer: expected a string",
          "invalid JSON",
        ] },
      },
    ],
    output: [
      "{ customer: 'Ann', items: [ { name: 'tea', amount: 1.5 } ] }",
      "order.items[1].amount: expected a number",
      "order.items[0]: 'name' is missing",
      "order.customer: expected a string",
      "invalid JSON",
    ],
  },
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
]

/** Programs that need something ts-static doesn't have, and how they do without it. */
export const harderPrograms: readonly Chapter[] = [
  {
    id: "streams",
    title: "Endless lists",
    example: "staticProgramStreams",
    introduction: [
      "Nothing in ts-static is computed later by itself. A list without an end still works if its rest is a function, which is called only when needed.",
      "`sieve` finds prime numbers this way: every prime removes its multiples from the numbers after it.",
    ],
    steps: [
      {
        label: "Compute the rest at once",
        explanation: "The compiler expects a function. Without it, the program would never end.",
        edits: [{ find: "rest: () => fibonacci(b, a + b)", replace: "rest: fibonacci(b, a + b)" }],
        expected: { error: "Type 'Stream<bigint>' is not assignable to type '() => Stream<bigint>'." },
      },
      {
        label: "Add the square numbers",
        explanation: "Any rule that leads from one element to the next makes a stream.",
        edits: [
          {
            find: "const fibonacci =",
            replace:
              "const squares = (n: bigint): Stream<bigint> => ({ first: n * n, rest: () => squares(n + 1) });\nconsole.log(take(squares(1), 10).map(n => `${n}`).join(\" \"));\n\nconst fibonacci =",
          },
        ],
        expected: { output: [
          "2 3 5 7 11 13 17 19 23 29 31 37 41 43 47",
          "1 4 9 16 25 36 49 64 81 100",
          "0 1 1 2 3 5 8 13 21 34 55 89 144 233 377",
        ] },
      },
    ],
    output: ["2 3 5 7 11 13 17 19 23 29 31 37 41 43 47", "0 1 1 2 3 5 8 13 21 34 55 89 144 233 377"],
  },
  {
    id: "long-loop",
    title: "Long loops",
    example: "staticProgramLongLoop",
    introduction: [
      "There is no `while`, and a function that calls itself for each step runs out of stack after some thousand steps. A later version of the compiler will turn such calls into loops.",
      "Until then, `advance` calls itself twice with half the work. The calls are never more than about 64 deep, however many steps there are.",
    ],
    steps: [
      {
        label: "Take a million steps",
        explanation: "Ten times as many steps need no more stack.",
        edits: [{ find: "n > 100000 ?", replace: "n > 1000000 ?" }],
        expected: { output: ["500000500000n", "21n"] },
      },
    ],
    output: ["5000050000n", "21n"],
  },
  {
    id: "widgets",
    title: "Hidden types",
    example: "staticProgramWidgets",
    introduction: [
      "Each widget in the list has a state of another type: a number, a yes or no, and a list. TypeScript programs often use `any` for this, which ts-static doesn't have.",
      "A widget only accepts functions that work for every type of state. So they can pass its state to its own `draw` and `click`, and nothing else.",
    ],
    steps: [
      {
        label: "Look into a widget",
        explanation: "Outside the widget, nobody knows the type of its state. So it can't be used as a number.",
        edits: [
          {
            find: "const draw = (w: Widget): string => w.use(({ state, draw }) => draw(state));",
            replace: "const draw = (w: Widget): string => w.use(({ state, draw }) => draw(state + 1));",
          },
        ],
        expected: { error: "Operator '+' cannot be applied to types 'S' and 'bigint'." },
      },
      {
        label: "Add another widget",
        explanation: "The list accepts it, whatever its state is. This one has a record.",
        edits: [
          {
            find: "    widget<string[]>(",
            replace:
              "    widget<{ on: boolean; name: string }>({ state: { on: false, name: \"lamp\" }, draw: s => `${s.name} ${s.on ? \"on\" : \"off\"}`, click: s => ({ ...s, on: !s.on }) }),\n    widget<string[]>(",
          },
        ],
        expected: { output: [
          "clicked 0 times [ ] lamp off ()",
          "clicked 1 times [x] lamp on (*)",
          "clicked 2 times [ ] lamp off (**)",
        ] },
      },
    ],
    output: ["clicked 0 times [ ] ()", "clicked 1 times [x] (*)", "clicked 2 times [ ] (**)"],
  },
  {
    id: "typed-expressions",
    title: "Expressions with types",
    example: "staticProgramTypedExpressions",
    introduction: [
      "An `Expression<bigint>` evaluates to a number, and an `Expression<boolean>` to yes or no. So `evaluate` returns the right type for each.",
      "The compiler can't conclude from the kind `add` that the result is a number. In TypeScript, one would claim it with `as`. Here, the expression contains the function `prove`, which shows it.",
    ],
    steps: [
      {
        label: "Add a number and a comparison",
        explanation: "This makes no sense, so it is not an expression.",
        edits: [{ find: "const three = add(two, constant<bigint>(1));", replace: "const three = add(two, less(two, two));" }],
        expected: { error: "Argument of type 'Expression<boolean>' is not assignable to parameter of type 'Expression<bigint>'." },
      },
    ],
    output: ["3n false less"],
  },
  {
    id: "graphs",
    title: "Data in circles",
    example: "staticProgramGraphs",
    introduction: [
      "Values never change, so a value can't contain itself: it would have to exist before it is made. Ann and Bob know each other through functions, which are called later.",
      "Two equal values are the same value, so a search can't recognise a place it has visited. The roads therefore lead to names.",
    ],
    steps: [
      {
        label: "Start in Bregenz",
        explanation: "No road leads away from there.",
        edits: [{ find: `visit(roads, [], "Wien")`, replace: `visit(roads, [], "Bregenz")` }],
        expected: { output: ["Bob knows Ann; Cem knows Bob", "Bregenz"] },
      },
      {
        label: "Build a road to Bregenz",
        explanation: "The search still ends, although the roads form circles.",
        edits: [{ find: `Salzburg: ["Graz"]`, replace: `Salzburg: ["Graz", "Bregenz"]` }],
        expected: { output: ["Bob knows Ann; Cem knows Bob", "Wien -> Linz -> Salzburg -> Graz -> Bregenz"] },
      },
    ],
    output: ["Bob knows Ann; Cem knows Bob", "Wien -> Linz -> Salzburg -> Graz"],
  },
  {
    id: "state",
    title: "Things that change",
    example: "staticProgramState",
    introduction: [
      "There are no variables, so a function that changes something returns the next state with its result.",
      "A dice roll returns the generator for the next roll. `fibonacci` returns what it has learned, which makes it fast. A click returns the next counter.",
    ],
    steps: [
      {
        label: "Change the counter",
        explanation: "Values never change, also when they come from a function.",
        edits: [
          {
            find: "console.log(counter(0).click().click().count);",
            replace: "counter(0).count = 1;\nconsole.log(counter(0).click().click().count);",
          },
        ],
        expected: { error: "Cannot assign to 'count' because it is a read-only property." },
      },
      {
        label: "Start with another seed",
        explanation: "The rolls differ, but are the same in every run.",
        edits: [{ find: "seed: 42", replace: "seed: 7" }],
        expected: { output: ["1 4 5 4 1 2 1 4", "354224848179261915075n", "2n"] },
      },
    ],
    output: ["4 3 6 5 2 1 6 1", "354224848179261915075n", "2n"],
  },
  {
    id: "statistics",
    title: "Whole numbers and fractions",
    example: "staticProgramStatistics",
    introduction: [
      "Whole numbers are `bigint` and can be of any size. A `double` can have a fraction, but isn't always exact. Neither becomes the other by itself.",
      "The functions that convert them are still missing in the library. `toNumber` and `round` take a detour through the text of the number.",
    ],
    steps: [
      {
        label: "Divide by the length",
        explanation: "The length of a list is a `bigint`, and the sum is a `double`.",
        edits: [{ find: "sum(values) / toNumber(values.length)", replace: "sum(values) / values.length" }],
        expected: { error: "Operator '/' cannot be applied to types 'double' and 'bigint'." },
      },
    ],
    output: ["5 2 undefined", "3n Error { message: \"NaN can't be rounded\" } 142857142857142857142857142857n"],
  },
  {
    id: "effects",
    title: "Waiting for answers",
    example: "staticProgramEffects",
    introduction: [
      "A program can't wait for an answer, because there is no `async`. Here, a dialogue is a value that says what to do next.",
      "`run` carries it out with answers from a list. Another function could ask a person instead, without a change to the dialogue.",
    ],
    steps: [
      {
        label: "Order something else",
        explanation: "The second customer now answers both questions.",
        edits: [{ find: `run(order, ["coffee"])`, replace: `run(order, ["coffee", "small"])` }],
        expected: { output: [
          "Tea or coffee?",
          "Not 'water'.",
          "Tea or coffee?",
          "Small or large?",
          "{ drink: 'tea', size: 'large' }",
          "Tea or coffee?",
          "Small or large?",
          "{ drink: 'coffee', size: 'small' }",
        ] },
      },
    ],
    output: [
      "Tea or coffee?",
      "Not 'water'.",
      "Tea or coffee?",
      "Small or large?",
      "{ drink: 'tea', size: 'large' }",
      "Tea or coffee?",
      "Small or large?",
      "Error { message: 'no more answers' }",
    ],
  },
]
