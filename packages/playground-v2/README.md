# ts-static playground

An introduction to ts-static and a playground, with programs that you can change and run in the browser. The compiler runs in the browser too, so no server is involved except for the files.

It is the TypeScript Playground v2 with the ts-static compiler, on the branch `ts-static`. The remote `upstream` is the original.

## Requirements

- Node.js 24 or later
- Go 1.27 or later, to build the compiler
- The ts-static repository, on its branch `ts-static`, in the folder `TypeScript` next to this repository. If it is elsewhere, set `TS_STATIC_REPO` to its path.
- pnpm 12. Without installing it, write `npx pnpm@12` instead of `pnpm` below.
- A current browser. It was tested in Chrome.

## Setting it up

Once, in the ts-static repository:

```sh
npm ci
```

Then, in `packages/playground-v2` of this repository, not in its root:

```sh
pnpm install
pnpm compiler
```

The second command builds the compiler and copies it and the example programs here. The first build takes about a minute, later ones a few seconds.

## Running it

In `packages/playground-v2`:

```sh
pnpm dev
```

Open <http://127.0.0.1:4173>. Press Ctrl+C in the terminal to stop the server.

There are two pages:

- **The introduction**, <http://127.0.0.1:4173>, is the start page: a text with short programs in it, each with its own editor and output. On the first visit, it asks before it loads the compiler.
- **The playground**, <http://127.0.0.1:4173/playground.html>, has one large editor, and a few whole programs as examples beside it. It asks as well, unless the introduction has already loaded the compiler.

To use another port, set `PORT`, as in `PORT=4174 pnpm dev`. Only one server can run in this folder, because each replaces the files in `dist`.

## After a change

| Changed | What to do |
| --- | --- |
| The compiler, its library or an example | Stop the server, run `pnpm compiler`, and start it again |
| `src/index.html` (the introduction) or `src/playground.html` | Restart the server |
| Other files in `src` | Reload the page |

The compiler is built from the files as they are, including changes that aren't committed.

If the compiler is already built, `node scripts/local-compiler.mjs --no-build` only copies it.

## Testing

| Command | What it checks |
| --- | --- |
| `pnpm test:tour` | Compiles and runs every program of the introduction and the examples, and compares the result with what the text says |
| `node node_modules/typescript/bin/tsc --noEmit` | The types of the app |
| `pnpm test` | The original tests |

The script `typecheck` also checks the original tests. It needs a full checkout of the website, and fails in a partial one.

## Hosting it

```sh
pnpm compiler
pnpm build:pages
```

This writes both pages to the folder `pages`, about 77 MB. Any host of static files can serve it, at any address, such as a GitHub Pages site. The host must use HTTPS. It needs no special headers, because a service worker adds those that the language server requires.

The build stops if the compiler contains changes that aren't committed. To publish them anyway, run `node scripts/build.mjs --pages --allow-modified`.

`tsc.wasm` has 53 MiB. Git warns about files above 50 MiB, and GitHub refuses those above 100 MiB. The size that the pages announce assumes that the host compresses the files.

### GitHub Pages

The `Deploy ts-static playground` workflow publishes this site when the playground's `ts-static` branch is pushed. It builds the latest `ts-static` branch of `ts-static/TypeScript`; pushing the compiler alone does not trigger a deployment.

To set it up, push the playground's `ts-static` branch, make it the repository's default branch, and choose **GitHub Actions** as the source in **Settings > Pages**. Disable the other, upstream workflows in **Actions** in both forks; changing the default branch alone does not prevent workflows on other branches from running. The site appears at the URL shown in the deployment.

## If something goes wrong

- **`pnpm install` fails with `ERR_PNPM_UNUSED_PATCH`:** it was run in the root of the repository. Run it in `packages/playground-v2`.
- **"The compiler is missing":** run `pnpm compiler`.
- **"Could not serve on port 4173":** the playground is probably running in another terminal.
- **The page shows an old program:** the browser keeps your changes. "Restore the example" brings back the original.

## Adding an example

The examples are whole programs, as somebody could write them. What explains a single part of the language belongs in the introduction, and a program that works around something the language doesn't have yet belongs in neither.

1. Add the program to the ts-static repository as a test in `tsc/testdata/tests/cases/static`. The programs in its folder `docs/ts-static/examples` already are tests, `staticProgram<Name>.ts`. Comments at the start, followed by an empty line, are left out in the playground.
2. Describe it in `src/tour/chapters.ts`, with the changes that readers can apply and what each one leads to.
3. Run `compiler` and `test:tour`.

## Changing the introduction

Its text and programs are in `src/introduction/article.ts`, in groups of sections, which the menu shows as well. The programs are tests as well, `staticIntro<Name>.ts`. All of them are compiled as one project, in which each is a module of its own.

## What differs from the original

- `src/tour/` has the examples, `src/introduction/` is the introduction, `src/run.worker.ts` runs programs, and `src/local-distribution.ts` loads the compiler.
- Programs are ES modules. They run by themselves when they have no errors, and are stopped after 5 seconds. Files that import each other in a circle can't run.
- The folder has its own `pnpm-workspace.yaml` and lockfile, so it doesn't need the rest of the website.
- The menu of compiler versions and the types of npm packages are switched off.
- `pnpm build` still writes its result into the TypeScript website, as in the original. The build for hosting is `pnpm build:pages`.
