import type { Chapter } from "../tour/chapters"

/** A short program in the text. Its fields mean the same as those of a chapter. */
export type Program = Pick<Chapter, "example" | "steps" | "output">

export type Section = { title: string; blocks: readonly (string | Program)[] }

/** The introduction, in groups of sections. Strings are paragraphs, in which text between backticks is code. */
export const article: readonly { title: string; sections: readonly Section[] }[] = [
  {
    title: "Values",
    sections: [
      {
        title: "Values never change",
        blocks: [
          "A value never changes after it has been created. To change something, a program creates a new value, and the old one stays as it was. In TypeScript, `const` protects only the name: the properties of an object can still change.",
          {
            example: "staticIntroImmutable",
            output: ["{ owner: 'Ada', items: [ 'tea' ] }", "{ owner: 'Ada', items: [ 'tea', 'milk' ] }"],
            steps: [
              {
                label: "Change the owner",
                explanation: "All properties are read-only, without `readonly` in the type.",
                edits: [{ find: "console.log(cart);", replace: 'cart.owner = "Bob";\nconsole.log(cart);' }],
                expected: { error: "Cannot assign to 'owner' because it is a read-only property." },
              },
              {
                label: "Push an item",
                explanation: "Arrays have no methods that change them, such as `push` or `sort`.",
                edits: [{ find: "console.log(cart);", replace: 'cart.items.push("milk");\nconsole.log(cart);' }],
                expected: { error: "Property 'push' does not exist on type 'string[]'." },
              },
              {
                label: "Write let",
                explanation: "Names keep their value too, so there is only `const`.",
                edits: [{ find: "const cart", replace: "let cart" }],
                expected: { error: "'let' cannot be used when option 'static' is enabled. Use 'const' instead." },
              },
            ],
          },
        ],
      },
      {
        title: "Numbers have three types",
        blocks: [
          "A `bigint` is a whole number of any size. A `double` can have a fraction, but is rounded, like every number in TypeScript. A `decimal` is exact, with any number of digits. Written without a fraction, a number such as `2` can be a `bigint` or a `double`, whichever is needed. If nothing decides, it is a `bigint`.",
          {
            example: "staticIntroNumbers",
            output: ["1267650600228229401496703205376n", "1.5", "0.1000000000000000000001"],
            steps: [
              {
                label: "Mix the types",
                explanation:
                  "A `bigint` can be too large for a `double`, which would round it. So the compiler rejects the call.",
                edits: [{ find: "average(1, 2)", replace: "average(grains(3), 2)" }],
                expected: { error: "Argument of type 'bigint' is not assignable to parameter of type 'double'." },
              },
              {
                label: "Divide a whole number",
                explanation: "Half of a whole number can have a fraction, so only a `double` can be divided.",
                edits: [{ find: "grains(100)", replace: "grains(100) / 2" }],
                expected: { error: "Operator '/' cannot be applied to types 'bigint' and '2'." },
              },
              {
                label: "Convert the price",
                explanation: "`toDouble` rounds, but only because the program asks for it.",
                edits: [{ find: "console.log(price)", replace: "console.log(toDouble(price) + 0.2)" }],
                expected: { output: ["1267650600228229401496703205376n", "1.5", "0.30000000000000004"] },
              },
            ],
          },
        ],
      },
      {
        title: "Equality compares contents",
        blocks: [
          "Two objects or arrays are equal if they have the same contents. In TypeScript, `===` asks whether they are the same object in memory, so all three lines would print `false`.",
          {
            example: "staticIntroEquality",
            output: ["true", "true", "false"],
            steps: [
              {
                label: "Compare with a text",
                explanation: "A `Point` is never equal to a text, so the comparison must be a mistake.",
                edits: [{ find: "line.from === { x: 0, y: 0 }", replace: 'line.from === "0, 0"' }],
                expected: {
                  error: "This comparison appears to be unintentional because the types 'Point' and 'string' have no overlap.",
                },
              },
              {
                label: "Ask which point is smaller",
                explanation: "`<` compares two numbers or two texts. Objects have no order. JavaScript would answer `false`, whatever the points are.",
                edits: [{ find: "line.from === { x: 0, y: 0 }", replace: "line.from < line.to" }],
                expected: { error: "Operator '<' cannot be applied to types 'Point' and 'Point'." },
              },
              {
                label: "Add a function to the point",
                explanation: "Whether two functions do the same can't be decided, so values that contain functions can't be compared.",
                edits: [
                  { find: "type Point = { x: double; y: double };", replace: "type Point = { x: double; y: double; show?: () => string };" },
                  { find: "console.log(line.from === { x: 0, y: 0 });\n", replace: "" },
                  { find: "console.log([line.from, line.to] === [line.to, line.from]);", replace: "" },
                  { find: "line === { from: start, to: { x: 3, y: 4 } }", replace: "line === line" },
                ],
                expected: {
                  error: "Values of types 'Line' and 'Line' cannot be compared with '===' when option 'static' is enabled, because both can be or contain a function.",
                },
              },
              {
                label: "Leave out the label",
                explanation:
                  "`Path` declares no `label`, which counts as a missing one. So a line can equal a path if its own label is missing. If `label` were required, the two would never be equal, and comparing them would be an error.",
                edits: [
                  {
                    find: "console.log(line.from === { x: 0, y: 0 });",
                    replace:
                      'type Path = { from: Point; to: Point };\nconst path: Path = line;\nconst named: Line = { ...line, label: "road" };\nconsole.log(line === path, named === path);',
                  },
                ],
                expected: { output: ["true false", "true", "false"] },
              },
              {
                label: "Compare with a missing number",
                explanation: "`NaN` is the result of a calculation without an answer. Unlike in TypeScript, it equals itself, so every value does.",
                edits: [
                  {
                    find: "console.log(line.from === { x: 0, y: 0 });",
                    replace: "const unknown = 0.0 / 0.0;\nconsole.log(unknown === unknown);",
                  },
                ],
                expected: { output: ["true", "true", "false"] },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "Types",
    sections: [
      {
        title: "Types describe structure",
        blocks: [
          "Most types in ts-static are built from a few parts: objects, arrays, functions, and unions of other types.",
          {
            example: "staticIntroBlocks",
            output: ["[ '0/0', '3/4', '3/0.5' ]", "[ '0/0', '3/4' ]", "[ 'slow', 4.5 ]"],
            steps: [
              {
                label: "Add a third point to the leg",
                explanation: "A `Route` can have any length, but a `Leg` has exactly two points.",
                edits: [{ find: "const leg: Leg = [home, { x: 3, y: 4 }]", replace: "const leg: Leg = [home, home, home]" }],
                expected: { error: "Type '[Point, Point, Point]' is not assignable to type 'Leg'." },
              },
              {
                label: "Print the function",
                explanation: "`console.log` accepts every value except functions, and objects and arrays that contain functions.",
                edits: [{ find: "console.log(speeds);", replace: "console.log(describe);" }],
                expected: { error: "Argument of type 'Describe' is not assignable to parameter of type 'Printable'." },
              },
            ],
          },
          "These types are structural: only their parts count, and their names don't matter. A `Ship` can be used as a `Person`, because it has the same properties with the same types.",
          {
            example: "staticIntroStructure",
            output: ["Aurora turns 100", "Ada turns 36"],
            steps: [
              {
                label: "Give the ship a length instead",
                explanation: "Now a part is missing, so a `Ship` is no longer a `Person`.",
                edits: [
                  { find: "type Ship = { name: string; age: double }", replace: "type Ship = { name: string; length: double }" },
                  { find: "age: 99", replace: "length: 99" },
                ],
                expected: { error: "Property 'age' is missing in type 'Ship' but required in type 'Person'." },
              },
              {
                label: "Write String",
                explanation: "TypeScript accepts `String`, although `string` is meant almost always. Here the name is free, so a program can declare a `String` of its own.",
                edits: [{ find: "const celebrate", replace: "type Harbor = { city: String };\n\nconst celebrate" }],
                expected: { error: "'String' cannot be used when option 'static' is enabled. Use 'string' instead." },
              },
            ],
          },
        ],
      },
      {
        title: "Values fit their types exactly",
        blocks: [
          "A value has exactly the structure that its type describes. If it is converted to a type with fewer properties, the others are dropped. Here, `user` has no password, neither in its type nor at runtime.",
          {
            example: "staticIntroConversion",
            output: ["{ name: 'Ada' }"],
            steps: [
              {
                label: "Spread the user",
                explanation:
                  "The password stays hidden. In TypeScript, `user` would still contain `\"secret\"`, and the spread would reveal it.",
                edits: [
                  {
                    find: "console.log(user);",
                    replace: 'console.log(user);\n\nconst row = { password: "hidden", ...user };\nconsole.log(row);',
                  },
                ],
                expected: { output: ["{ name: 'Ada' }", "{ password: 'hidden', name: 'Ada' }"] },
              },
              {
                label: "Ask for the password again",
                explanation:
                  "The type says that there may be a number, and there is nothing. In TypeScript, this compiles too, but `member.password` would be the text `\"secret\"`.",
                edits: [
                  {
                    find: "console.log(user);",
                    replace:
                      "console.log(user);\n\nconst member: { name: string; password?: double } = user;\nconsole.log(member);",
                  },
                ],
                expected: { output: ["{ name: 'Ada' }", "{ name: 'Ada' }"] },
              },
              {
                label: "Fit two types",
                explanation:
                  "A value takes the first type of a union that fits, unless another one keeps all of that and more. Here, both keep one property, so the first one takes it.",
                edits: [
                  {
                    find: "console.log(user);",
                    replace:
                      'console.log(user);\n\nconst both = { email: "ada@example.com", phone: "0316 1234" };\nconst contact: { email: string } | { phone: string } = both;\nconsole.log(contact);',
                  },
                ],
                expected: { output: ["{ name: 'Ada' }", "{ email: 'ada@example.com' }"] },
              },
              {
                label: "Declare the password",
                explanation: "Now `User` mentions the password, so it is kept, and the JavaScript contains no conversion.",
                edits: [
                  { find: "type User = { name: string }", replace: "type User = { name: string; password: string }" },
                ],
                expected: { output: ["{ name: 'Ada', password: 'secret' }"] },
              },
            ],
          },
          "Conversions also reach inside lists.",
          { example: "staticIntroConversionList", output: ["[ { name: 'Ada' }, { name: 'Bob' } ]"], steps: [] },
          "They also apply to functions. `register` calls `create`, but what it returns has only a name.",
          {
            example: "staticIntroConversionFunction",
            output: ["{ name: 'Cleo', password: 'changeme' }", "{ name: 'Cleo' }"],
            steps: [],
          },
        ],
      },
      {
        title: "Values can be missing",
        blocks: [
          "The `?` says that a user may have no email. A missing email and one that is `undefined` are the same, so `bob` has only a name. In TypeScript, `bob` would have an `email` that contains `undefined`.",
          {
            example: "staticIntroMissing",
            output: ["{ name: 'Bob' }", "Ada: ada@example.org", "Bob: no email"],
            steps: [
              {
                label: "Expect an email",
                explanation: "Without `??`, nothing covers the users who have no email.",
                edits: [{ find: 'email ?? "no email"', replace: "email.length" }],
                expected: { error: "'email' is possibly 'undefined'." },
              },
              {
                label: "Compare with another Bob",
                explanation: "Both have only a name, so they are equal.",
                edits: [{ find: "console.log(bob);", replace: 'console.log(bob === { name: "Bob" });' }],
                expected: { output: ["true", "Ada: ada@example.org", "Bob: no email"] },
              },
              {
                label: "Spread a missing email",
                explanation: "Bob has no email, so the one of Ada stays. In TypeScript, `undefined` would replace it.",
                edits: [{ find: "console.log(bob);", replace: "console.log({ ...ada, ...bob });" }],
                expected: {
                  output: ["{ name: 'Bob', email: 'ada@example.org' }", "Ada: ada@example.org", "Bob: no email"],
                },
              },
              {
                label: "Always store the email",
                explanation: "Without the `?`, every user has an `email`, even if it is `undefined`.",
                edits: [{ find: "email?: string", replace: "email: string | undefined" }],
                expected: { output: ["{ name: 'Bob', email: undefined }", "Ada: ada@example.org", "Bob: no email"] },
              },
              {
                label: "Take a third user",
                explanation:
                  "There are only two, so an element of an array can be missing too. By default, TypeScript doesn't warn, and the program stops when it runs.",
                edits: [{ find: "console.log(bob);", replace: "console.log([ada, bob][2].name);" }],
                expected: { error: "Object is possibly 'undefined'." },
              },
            ],
          },
        ],
      },
      {
        title: "Dictionaries can have any key",
        blocks: [
          "`Settings` is a dictionary: its keys can be any texts, so there may be nothing under a key. `connect` needs an object that certainly has a `host`, and the comparison with `undefined` shows that there is one. `complete` fills in defaults, so its result always has a `host` and a `port`.",
          {
            example: "staticIntroDictionaries",
            output: ["connected to example.org", "no host", "connected to localhost"],
            steps: [
              {
                label: "Forget the check",
                explanation: "Without it, nobody knows whether there is a `host`.",
                edits: [
                  { find: 'settings.host !== undefined ? connect(settings) : "no host"', replace: "connect(settings)" },
                ],
                expected: { error: "Argument of type 'Settings' is not assignable to parameter of type '{ host: string; }'." },
              },
              {
                label: "Expect a user",
                explanation:
                  "There may be no `user`. By default, TypeScript assumes that there is a text under every key.",
                edits: [
                  {
                    find: 'console.log(connect(complete({ port: "8080" })));',
                    replace: 'const settings: Settings = { port: "8080" };\nconst user: string = settings.user;',
                  },
                ],
                expected: { error: "Type 'string | undefined' is not assignable to type 'string'." },
              },
              {
                label: "Use a number for the port",
                explanation:
                  "The settings can replace the default port by a text, so the port is one or the other. TypeScript would say that it is always a number.",
                edits: [
                  { find: 'port: "80" };', replace: "port: 80 };" },
                  {
                    find: 'console.log(connect(complete({ port: "8080" })));',
                    replace: "const port: bigint = complete({}).port;",
                  },
                ],
                expected: { error: "Type 'string | bigint' is not assignable to type 'bigint'." },
              },
            ],
          },
        ],
      },
      {
        title: "Some types are nominal",
        blocks: [
          "For other types, the name decides. An `Error` has a `message`, but it is not an object with a `message`, and neither can be used as the other. So a failure is never mistaken for data.",
          {
            example: "staticIntroNominal",
            output: ["Message: Tea is ready", "No tea left"],
            steps: [
              {
                label: "Show the failure",
                explanation: "`show` takes any object with a `message`, but an `Error` is a type of its own.",
                edits: [{ find: "show(note)", replace: "show(failure)" }],
                expected: { error: "Argument of type 'Error' is not assignable to parameter of type 'Message'." },
              },
              {
                label: "Write an error as an object",
                explanation: "The other direction fails too. Only `new Error` creates an `Error`.",
                edits: [{ find: 'new Error("No tea left")', replace: '{ message: "No tea left" }' }],
                expected: { error: "Type '{ message: string; }' is not assignable to type 'Error'." },
              },
            ],
          },
          "`string` and the three number types are nominal as well.",
          "Programs declare nominal types of their own with `class`. Here only `Email.parse` can create an `Email`, so every `Email` contains an `@`.",
          {
            example: "staticIntroClass",
            output: ["Sent to ada@example.org", "'ada' is not an email address"],
            steps: [
              {
                label: "Skip the check",
                explanation: "The constructor is private, so only functions of the class can call it.",
                edits: [{ find: 'sendTo("ada"))', replace: 'send(new Email("ada")))' }],
                expected: { error: "Constructor of class 'Email' is private and only accessible within the class declaration." },
              },
              {
                label: "Send to an object",
                explanation: "An object with the same members is not an `Email`.",
                edits: [{ find: "send(email)", replace: "send({ address: text })" }],
                expected: { error: "Argument of type '{ address: string; }' is not assignable to parameter of type 'Email'." },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "Match",
    sections: [
      {
        title: "Match literals",
        blocks: [
          "`match` takes a value and several functions, called handlers. It calls the first handler whose parameter fits the value, and returns its result. The simplest parameter type is a single value, such as `200`. The last handler has no type, and takes whatever is left.",
          {
            example: "staticIntroMatchNumbers",
            output: ["OK", "Not found", "Status 500"],
            steps: [
              {
                label: "Remove the last handler",
                explanation: "Every value needs a handler. A `bigint` can also be another number than 200 or 404.",
                edits: [{ find: ",\n    other => `Status ${other}`", replace: "" }],
                expected: { error: "No handler of this 'match' covers type 'bigint'." },
              },
            ],
          },
          "If the type lists all possible values, the compiler knows when none is left. No last handler is needed.",
          {
            example: "staticIntroMatchTexts",
            output: ["green", "yellow"],
            steps: [
              {
                label: "Add a value",
                explanation: "The compiler names the value that you forgot.",
                edits: [{ find: '"yellow";', replace: '"yellow" | "off";' }],
                expected: { error: "No handler of this 'match' covers type '\"off\"'." },
              },
            ],
          },
          "A type can also describe a part of a text. `${double}px` is any number followed by `px`, and the compiler writes the test for it.",
          {
            example: "staticIntroMatchTemplates",
            output: ["as wide as needed", "1.50px on the screen", "80% of the page", "no width: wide"],
            steps: [
              {
                label: "Accept any text before %",
                explanation: "This includes all numbers, so the handler for `${bigint}%` is never called.",
                edits: [{ find: "(size: `${double}px`)", replace: "(size: `${string}%`)" }],
                expected: { error: "This handler can never be reached, because the earlier handlers cover every value." },
              },
            ],
          },
          "An array pattern takes such a text apart. Each `${…}` is one part, and it arrives with its type: `post` is a `bigint`, so the program can calculate with it.",
          {
            example: "staticIntroMatchParts",
            output: ["ada: post 7, next is 8", "all posts of ada", "no page: /about"],
            steps: [
              {
                label: "Read one more part",
                explanation: "The compiler knows how many parts the text has.",
                edits: [{ find: "([user]: `/users/${string}`)", replace: "([user, post]: `/users/${string}`)" }],
                expected: {
                  error: "This pattern reads part 2 of a text of type '`/users/${string}`', but the number of its parts is 1.",
                },
              },
              {
                label: "Take any text apart",
                explanation: "A `string` has no parts. In JavaScript, this pattern would silently read the first character.",
                edits: [{ find: "other => `no page: ${other}`", replace: "([other]: string) => `no page: ${other}`" }],
                expected: {
                  error:
                    "An array pattern cannot read a text of type 'string', because it can be any string. Test the text with 'match' first, or write '[...text]' to read its characters.",
                },
              },
            ],
          },
          "A choice such as `\"px\" | \"%\"` is a part too. A template inside another one arrives as one text, which can be passed on to a function for this type.",
          {
            example: "staticIntroMatchInner",
            output: ["600", "4200"],
            steps: [
              {
                label: "Allow another unit",
                explanation: "`unit` can now be `\"em\"` as well, and `match` asks for a handler.",
                edits: [{ find: '"px" | "%"', replace: '"px" | "%" | "em"' }],
                expected: { error: "No handler of this 'match' covers type '\"em\"'." },
              },
            ],
          },
          "One handler can take several literals. Its parameter has only these, so `direction` is never `\"enter\"`.",
          {
            example: "staticIntroMatchKeys",
            output: ["Move left", "Select"],
            steps: [
              {
                label: "Forget the space key",
                explanation: "The compiler keeps track of each literal in the union.",
                edits: [{ find: '(_: "enter" | "space")', replace: '(_: "enter")' }],
                expected: { error: "No handler of this 'match' covers type '\"space\"'." },
              },
            ],
          },
        ],
      },
      {
        title: "Match objects",
        blocks: [
          "Literals can be parts of an object. The handler takes the object apart in the same place, and uses the properties that can vary.",
          {
            example: "staticIntroMatchObject",
            output: ["the origin", "on the y axis, at 1.5", "at 2.5 and 1.5"],
            steps: [
              {
                label: "Start with the y axis",
                explanation: "The origin is on the y axis too. The first handler now takes it, and the second is never called.",
                edits: [
                  {
                    find: '    (_: { x: 0.0; y: 0.0 }) => "the origin",\n    ({ y }: { x: 0.0; y: double }) => `on the y axis, at ${y}`,\n',
                    replace:
                      '    ({ y }: { x: 0.0; y: double }) => `on the y axis, at ${y}`,\n    (_: { x: 0.0; y: 0.0 }) => "the origin",\n',
                  },
                ],
                expected: { error: "This handler can never be reached, because the earlier handlers cover every value." },
              },
            ],
          },
          "This works at any depth. The handlers don't mention `total`, so it plays no role.",
          {
            example: "staticIntroMatchNested",
            output: ["by bike to Graz", "by plane to JP"],
            steps: [
              {
                label: "Only within Graz",
                explanation: "Now the city must fit too. The second order goes to Wien, so it needs a plane.",
                edits: [
                  { find: 'country: "AT"; city: string', replace: 'country: "AT"; city: "Graz"' },
                  { find: 'country: "JP", city: "Osaka"', replace: 'country: "AT", city: "Wien"' },
                ],
                expected: { output: ["by bike to Graz", "by plane to AT"] },
              },
            ],
          },
        ],
      },
      {
        title: "Match arrays",
        blocks: [
          "An array type can say how many elements there are. `[]` is empty, `[string]` has one element, and `[string, ...string[]]` has at least one.",
          {
            example: "staticIntroMatchArray",
            output: ["Nobody is here.", "Hello, Ada!", "Hello, Ada and Bob!", "Hello, Ada and 2 others!"],
            steps: [
              {
                label: "Forget the empty array",
                explanation: "The other handlers take one name, two names, and any larger number. The compiler sees that only `[]` is missing.",
                edits: [{ find: '    (_: []) => "Nobody is here.",\n', replace: "" }],
                expected: { error: "No handler of this 'match' covers type '[]'." },
              },
            ],
          },
          "Elements can be literals as well, which is enough to read simple commands.",
          {
            example: "staticIntroMatchCommand",
            output: ["Commands: help, add, remove", "Added tea", "Removed 2 items", "Unknown command"],
            steps: [],
          },
          "A function can take the first element and call itself with the rest. That is how you go through an array.",
          { example: "staticIntroMatchSum", output: ["7.5"], steps: [] },
        ],
      },
      {
        title: "Match types",
        blocks: [
          "So far, the values decided. A handler can also ask for a whole type, such as any `string` or any array of numbers.",
          {
            example: "staticIntroMatchTypes",
            output: ['the text "hello"', "a list with only 1.5", "a list of 3 numbers", "the number 0.5"],
            steps: [
              {
                label: "Swap the list handlers",
                explanation:
                  "Order matters. The first handler now takes every list, so the one for a single number can never be reached.",
                edits: [
                  {
                    find: "    ([only]: [double]) => `a list with only ${only}`,\n    (list: double[]) => `a list of ${list.length} numbers`,\n",
                    replace:
                      "    (list: double[]) => `a list of ${list.length} numbers`,\n    ([only]: [double]) => `a list with only ${only}`,\n",
                  },
                ],
                expected: {
                  error:
                    "This handler can never be reached, because the value has type 'double' here, which never fits type '[double]'.",
                },
              },
            ],
          },
          "Nominal types are told apart by their name here too. Both members have only a `message`, but an `Error` never fits `Message`.",
          {
            example: "staticIntroMatchNominal",
            output: ["Message: Tea is ready", "Failure: No tea left"],
            steps: [
              {
                label: "Swap the handlers",
                explanation: "This time the order doesn't matter, because no value fits both types.",
                edits: [
                  {
                    find: "    ({ message }: Message) => `Message: ${message}`,\n    ({ message }: Error) => `Failure: ${message}`);",
                    replace: "    ({ message }: Error) => `Failure: ${message}`,\n    ({ message }: Message) => `Message: ${message}`);",
                  },
                ],
                expected: { output: ["Message: Tea is ready", "Failure: No tea left"] },
              },
            ],
          },
          "The type can also describe data from outside. `JSON.parse` returns `Json`, which can be anything that JSON can contain, or an `Error`. The handler for `User` is called only if there is a name and it is a text.",
          {
            example: "staticIntroMatchJson",
            output: ["Hello, Ada!", "Hello, all 2 of you!", "Who are you?", "This is no JSON."],
            steps: [
              {
                label: "Ask for the age",
                explanation: "`User` now declares an age, so the list no longer fits: its users have none. Numbers in JSON are `decimal`, which keeps every digit.",
                edits: [{ find: "{ name: string }", replace: "{ name: string; age: decimal }" }],
                expected: { output: ["Hello, Ada!", "Who are you?", "Who are you?", "This is no JSON."] },
              },
            ],
          },
        ],
      },
      {
        title: "Match union types",
        blocks: [
          "A union type lists several types, its members. To choose a member, a handler only has to name a property that this member declares.",
          {
            example: "staticIntroMatchShapes",
            output: ["12.56", "9"],
            steps: [
              {
                label: "Add a triangle",
                explanation: "The compiler names the shape that no handler covers.",
                edits: [
                  {
                    find: "double };\n\nconst area",
                    replace: 'double }\n    | { kind: "triangle"; base: double; height: double };\n\nconst area',
                  },
                ],
                expected: {
                  error: "No handler of this 'match' covers type '{ kind: \"triangle\"; base: double; height: double; }'.",
                },
              },
              {
                label: "Handle the triangle",
                explanation: "With a third handler, the program compiles again.",
                edits: [
                  {
                    find: "double };\n\nconst area",
                    replace: 'double }\n    | { kind: "triangle"; base: double; height: double };\n\nconst area',
                  },
                  { find: "side * side);", replace: "side * side,\n    ({ base, height }) => base * height / 2);" },
                  {
                    find: "side: 3 }));",
                    replace: 'side: 3 }));\nconsole.log(area({ kind: "triangle", base: 4, height: 3 }));',
                  },
                ],
                expected: { output: ["12.56", "9", "6"] },
              },
            ],
          },
          "A handler can take several members at once, and use the properties that they have in common.",
          {
            example: "staticIntroMatchCommon",
            output: ["card costs 1.5", "transfer costs 0.5", "cash is free"],
            steps: [
              {
                label: "Use the number",
                explanation: "A transfer has no `number`, so the handler can't use it.",
                edits: [{ find: "({ kind, fee }: Card | Transfer) => `${kind} costs ${fee}`", replace: "({ kind, number }: Card | Transfer) => `${kind} ${number}`" }],
                expected: { error: "Property 'number' does not exist on type 'Card | Transfer'." },
              },
            ],
          },
          "The last handler can also pass the rest on. After the one for `Cash`, `online` has the type `Card | Transfer`, so another function can continue with it.",
          {
            example: "staticIntroMatchMembers",
            output: ["no fee", "a fee for card 1234", "a fee for account AT12"],
            steps: [
              {
                label: "Add a voucher",
                explanation: "`online` could now be a voucher, which `account` doesn't accept.",
                edits: [
                  { find: "type Cash", replace: 'type Voucher = { kind: "voucher"; code: string };\ntype Cash' },
                  { find: "Transfer | Cash;", replace: "Transfer | Cash | Voucher;" },
                ],
                expected: {
                  error: "Argument of type 'Card | Transfer | Voucher' is not assignable to parameter of type 'Card | Transfer'.",
                },
              },
            ],
          },
          "Data can fit several members of a union. It becomes the first of them, with only its properties, unless another one keeps all of that and more. The second contact has both an email and a phone number. No member keeps both, so the email comes first, as in `Contact`.",
          {
            example: "staticIntroMatchOrder",
            output: ["Call 0316 1234", "Write to ada@example.com", "no contact"],
            steps: [
              {
                label: "Prefer the phone",
                explanation: "Only the type has changed. The second contact now has a phone number, and its email is dropped.",
                edits: [{ find: "{ email: string } | { phone: string }", replace: "{ phone: string } | { email: string }" }],
                expected: { output: ["Call 0316 1234", "Call 0316 1234", "no contact"] },
              },
              {
                label: "Keep both",
                explanation: "The new member comes last, but it keeps the most. So the second contact stays whole.",
                edits: [
                  { find: "{ email: string } | { phone: string };", replace: "{ email: string } | { phone: string } | { email: string; phone: string };" },
                  { find: "    ({ email }) => `Write to ${email}`,", replace: "    ({ email, phone }) => `Write to ${email} or call ${phone}`,\n    ({ email }) => `Write to ${email}`," },
                ],
                expected: { output: ["Call 0316 1234", "Write to ada@example.com or call 0316 1234", "no contact"] },
              },
              {
                label: "Swap the handlers",
                explanation: "This changes nothing. When `reach` is called, the contact already has only one of the two.",
                edits: [
                  {
                    find: "    ({ email }) => `Write to ${email}`,\n    ({ phone }) => `Call ${phone}`);",
                    replace: "    ({ phone }) => `Call ${phone}`,\n    ({ email }) => `Write to ${email}`);",
                  },
                ],
                expected: { output: ["Call 0316 1234", "Write to ada@example.com", "no contact"] },
              },
            ],
          },
        ],
      },
      {
        title: "Match function types",
        blocks: [
          "Functions are values too. Here, a text is either ready or has to be computed.",
          { example: "staticIntroMatchLazy", output: ["ready", "computed"], steps: [] },
          "`match` even tells two functions apart by their types. JavaScript can't do that, so the compiler stores a number with each function. You can see it as `label` in the JavaScript.",
          {
            example: "staticIntroMatchFunctions",
            output: ["the text Ada", "half of it is 1.5"],
            steps: [
              {
                label: "Add a third type",
                explanation: "The compiler also knows which function types are left.",
                edits: [{ find: "(() => double);", replace: "(() => double) | (() => boolean);" }],
                expected: { error: "No handler of this 'match' covers type '() => boolean'." },
              },
              {
                label: "Join two lists of functions",
                explanation: "`join` works for lists of all lengths and types. Its functions still get the right numbers, because the compiler knows the types at each call.",
                edits: [
                  {
                    find: "console.log(show(name));\nconsole.log(show(size));",
                    replace: "const join = <X extends Source[], Y extends Source[]>(x: X, y: Y): [...X, ...Y] => [...x, ...y];\nfor (const source of join([name], [size])) console.log(show(source));",
                  },
                ],
                expected: { output: ["the text Ada", "half of it is 1.5"] },
              },
            ],
          },
          "The parameters count as well. So a list can hold listeners for different events, and each gets the event that it expects.",
          {
            example: "staticIntroMatchListeners",
            output: ["clicked at 1.5 and 2.5", "pressed Enter"],
            steps: [],
          },
        ],
      },
      {
        title: "Errors are values",
        blocks: [
          "A function that can fail returns an `Error`, and its type says so. The caller has to deal with it before using the result. In TypeScript, a function can throw an error without mentioning it in its type.",
          {
            example: "staticIntroErrors",
            output: ["You will be 37", "Sorry, 'young' is not an age"],
            steps: [
              {
                label: "Forget the error",
                explanation: "Now `age` can still be an `Error`, and you can't add 1 to that.",
                edits: [{ find: "    ({ message }: Error) => `Sorry, ${message}`,\n", replace: "" }],
                expected: { error: "Operator '+' cannot be applied to types 'bigint | Error' and 'bigint'." },
              },
              {
                label: "Pass the error on",
                explanation:
                  "`?.` reads a property only if there is no error. Otherwise the result is the error itself, so its type is `bigint | Error`.",
                edits: [
                  {
                    find: 'console.log(birthday("36"));\nconsole.log(birthday("young"));',
                    replace:
                      'const parseUser = (text: string): { age: bigint } | Error => match(parseAge(text),\n    (error: Error) => error,\n    age => ({ age }));\n\nconst ageOf = (text: string): bigint | Error => parseUser(text)?.age;\n\nconst show = (age: bigint | Error): string => match(age,\n    ({ message }: Error) => `Sorry, ${message}`,\n    years => `${years} years`);\n\nconsole.log(show(ageOf("36")));\nconsole.log(show(ageOf("young")));',
                  },
                ],
                expected: { output: ["36 years", "Sorry, 'young' is not an age"] },
              },
              {
                label: "Write try",
                explanation: "There is nothing to catch, because errors are returned.",
                edits: [
                  {
                    find: 'console.log(birthday("young"));',
                    replace: 'try {\n    console.log(birthday("young"));\n} catch {}',
                  },
                ],
                expected: { error: "'try' cannot be used when option 'static' is enabled." },
              },
            ],
          },
          "`throw` still exists, for mistakes in the program itself. It stops the program, and nothing can catch it.",
        ],
      },
    ],
  },
  {
    title: "Generics",
    sections: [
      {
        title: "Generic functions",
        blocks: [
          "A generic function works for many types. `T` stands for the type of the elements, whatever it is.",
          {
            example: "staticIntroGenericFirst",
            output: ["Ada", "1.5", "undefined"],
            steps: [
              {
                label: "Always promise a value",
                explanation: "An empty array has no first element, so the compiler rejects the promise.",
                edits: [{ find: "T | undefined =>", replace: "T =>" }],
                expected: { error: "Type 'T | undefined' is not assignable to type 'T'." },
              },
              {
                label: "Accept only objects",
                explanation:
                  "`{}` stands for every object, whatever its properties are, so a text isn't accepted. In TypeScript, `T extends {}` accepts everything except `undefined` and `null`.",
                edits: [
                  {
                    find: "console.log(first<string>([]));",
                    replace: "const same = <T extends {}>(value: T): T => value;\nconsole.log(same({ x: 1.5 }));\nconsole.log(same(\"Ada\"));",
                  },
                ],
                expected: {
                  error: "Type '\"Ada\"' cannot be converted to type '{}' because they are different kinds of values.",
                },
              },
            ],
          },
          "`T` can be a member of a union. `or` replaces an error with another value.",
          {
            example: "staticIntroGenericFallback",
            output: ["1.5", "0"],
            steps: [
              {
                label: "Forget the error",
                explanation: "Without the first handler, `rest` can still be an `Error`.",
                edits: [{ find: "    (_: Error) => fallback,\n", replace: "" }],
                expected: { error: "Type 'T | Error' is not assignable to type 'T'." },
              },
            ],
          },
          "With two type parameters, a function can turn an array of `T` into an array of `R`.",
          {
            example: "staticIntroGenericMap",
            output: ["[ 'Ada!', 'Bob!' ]", "[ 'number 1.5', 'number 2.5' ]"],
            steps: [
              {
                label: "Forget to change the first",
                explanation: "The result would contain a `T`, but only an `R` is allowed.",
                edits: [{ find: "[change(first),", replace: "[first," }],
                expected: { error: "Type '[] | (T | R)[]' is not assignable to type 'R[]'." },
              },
            ],
          },
          "`contains` compares its elements, so it can't take every type. `T extends Data` accepts all types without functions.",
          {
            example: "staticIntroGenericContains",
            output: ["true", "true"],
            steps: [
              {
                label: "Accept every type",
                explanation: "Without `Data`, someone could call `contains` with a list of functions.",
                edits: [{ find: "<T extends Data>", replace: "<T>" }],
                expected: {
                  error: "Values of types 'T' and 'T' cannot be compared with '===' when option 'static' is enabled, because type parameter 'T' can stand for a type with functions. Add 'Data' to its constraint.",
                },
              },
              {
                label: "Search in a list of functions",
                explanation: "The mistake is reported where `contains` is called.",
                edits: [
                  { find: 'console.log(contains(["Ada", "Bob"], "Bob"));', replace: "const greet = () => \"Hello\";\nconsole.log(contains([greet], greet));" },
                ],
                expected: { error: "Type '() => string' is not assignable to type 'Data'." },
              },
              {
                label: "Compare two unknown types",
                explanation: "`T` and `U` can both stand for a function. If one of them extends `Data`, only the other can, and a function never equals data.",
                edits: [
                  {
                    find: 'console.log(contains(["Ada", "Bob"], "Bob"));',
                    replace: 'const isSame = <T, U>(a: string | T, b: string | U) => a === b;\nconsole.log(isSame<bigint, bigint>("Ada", "Ada"));',
                  },
                ],
                expected: {
                  error: "Values of types 'string | T' and 'string | U' cannot be compared with '===' when option 'static' is enabled, because type parameter 'T' can stand for a type with functions. Add 'Data' to its constraint.",
                },
              },
            ],
          },
        ],
      },
      {
        title: "Generic types",
        blocks: [
          "Types can be generic as well, and contain themselves. A `Tree<T>` is either a value or two smaller trees, and each function has one handler for each case.",
          {
            example: "staticIntroGenericTree",
            output: ["[ 'Ada', 'Bob', 'Cleo' ]", "[ true, false, false ]"],
            steps: [],
          },
        ],
      },
      {
        title: "Match a type parameter",
        blocks: [
          "A handler can also ask for `T` itself. `decode` accepts whatever type you call it with, and checks the data against it. As in TypeScript, there are no types when the program runs. Instead, the compiler creates a version of `decode` for `User` and another one for `User[]`, each with its own check.",
          {
            example: "staticIntroGenericDecode",
            output: ["Hello, Ada!", "The data has another shape"],
            steps: [
              {
                label: "Use the age",
                explanation: "Only the type has changed, and `decode` now checks and returns the age too.",
                edits: [
                  { find: "{ name: string }", replace: "{ name: string; age: decimal }" },
                  { find: "({ name }) => `Hello, ${name}!`", replace: "({ name, age }) => `${name} is ${age}`" },
                ],
                expected: { output: ["Ada is 36", "The data has another shape"] },
              },
              {
                label: "Require an email",
                explanation: "The data has no email, so it isn't a `User`.",
                edits: [{ find: "{ name: string }", replace: "{ name: string; email: string }" }],
                expected: { output: ["The data has another shape", "The data has another shape"] },
              },
            ],
          },
        ],
      },
    ],
  },
]

export const introductionPrograms: readonly Program[] = article
  .flatMap(({ sections }) => sections)
  .flatMap(({ blocks }) => blocks.filter(block => typeof block !== "string"))
