# Maintainer guide

**What this is.** How `@exponentialcms/vitepress` is built, tested, documented and released: architecture, build, CI,
how to add an option or follow a change of VitePress or the server, and the release checklist. **When to use it.**
Before your first pull request, and before every release.

Quick example, the full local check that CI runs:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run check:cjs && npm run docs:check && npm run examples && npm pack --dry-run
```

## Architecture

```text
src/
  index.ts      the public API: every export, nothing else
  loader.ts     the walk options, defineExponentialLoader(), exponentialPaths(), slug and params checks
  markdown.ts   vitepressSafeMarkdown(), richTextMarkdown(), RichTextInput (and documentOf, not exported)
  slug.ts       safeSlug()
test/           unit tests (node:test) with a client double
contract/       contract tests of the loader and the paths against a real site (npm run test:contract;
                EXPONENTIAL_CONTRACT_URL names a demo or test site, read only)
examples/       runnable examples; _mock/site.ts is the mock site, _mock/tree.ts the content tree that answers the walk
scripts/        build, test, CJS check, docs and examples tooling; doc-files/ holds stubs blocks import by path
docs/           these documents; api-reference.md is generated
```

Design rules:

- **No import of VitePress.** The package returns the shapes VitePress documents; VitePress stays an optional peer.
- **No partial output.** The walk of `@exponentialcms/query` throws when incomplete; nothing here catches it.
- **Content never reaches Vue's compiler.** Every route's `content` goes through `vitepressSafeMarkdown()`.
- **Slugs are one safe segment, unique.** Anything else stops the build.
- **The walk is `@exponentialcms/query`'s.** This package adds `urlAlias` to the selection and passes options through.

## Build

| Script | Does |
|---|---|
| `npm run build` | ESM and CommonJS builds into `dist/` |
| `npm run check:cjs` | requires the CommonJS build |
| `npm run typecheck`, `npm run lint`, `npm test` | as usual |
| `npm run docs:api` | regenerates `docs/api-reference.md` from the TSDoc of `src/` |
| `npm run docs:check` | fails on a stale API reference, an export without TSDoc or `@example`, an unclosed fence in an example; then type-checks every TypeScript block of the README, the docs and the example READMEs (bundler resolution, see `scripts/doc-check.config.json`), parses the JavaScript and JSON blocks, and counts the rest |
| `npm run examples` | compiles `examples/` and runs each `main.ts` against the mock tree |

`docs:check` and `examples` import the package by its own name, resolved to `dist/`: build first. On a shared host,
run builds niced and one at a time.

## CI

`.github/workflows/ci.yml`, on every push to `main` and every pull request, on Node 20, 22 and 24: lint, typecheck,
test, build, check:cjs, docs:check, examples, pack. `live.yml` runs daily against an Exponential 6 site.

## Documentation rules

- Every export has a TSDoc summary and an `@example` with a ` ```ts ` block; `docs/api-reference.md` is generated.
- Every code block names its language. TypeScript blocks may use the ambient names of `scripts/doc-globals.d.ts`
  (`client`, `request`), VitePress's API from `scripts/doc-shims.d.ts`, and the stub `.vitepress/exponential.ts` of
  `scripts/doc-files/`, which the checker copies next to the blocks so relative imports resolve.
- Every page opens with "What this is / When to use it" and a quick example. Terms follow [glossary.md](glossary.md).

## Adding things

### A walk option

The walk belongs to `@exponentialcms/query`. Add the option there first; then add it to `ExponentialWalkOptions` and
pass it through in `walk()` of `src/loader.ts` (only when defined, because of `exactOptionalPropertyTypes`); document
it in [configuration.md](configuration.md); show it in example 02. A `signal` option would be the natural next one:
the walk already takes one.

### A paths option

Add it to `ExponentialPathsOptions` with TSDoc stating the default, apply it in `exponentialPaths()`, test it
(`test/vitepress.test.ts`), add a row to [configuration.md](configuration.md) and a case to example 04.

### A new datatype or field

Nothing here: the selection is yours, and fields pass through as the server sends them. Rich text of a new rich text
datatype would need `@exponentialcms/richtext` first.

### A new VitePress raw-text directive

If VitePress starts reading another pattern from the raw page text, break it in `breakRawDirectives()` of
`src/markdown.ts` (everywhere, code included), add a test in the "includes, code imports and param markers" test and a
case to example 05, and a row to [safe-markdown.md](safe-markdown.md) and [security.md](security.md).

## Following the server's schema

The walk's query (`ExponentialWalkChildren`) is `@exponentialcms/query`'s and is covered by its contract tests. When
the server changes, regenerate nothing here; check that the live workflow stays green.

## Release checklist

Releases are made by a maintainer, by hand. **A published version is permanent**: it can never be changed, replaced or
withdrawn, on npm or as a git tag.

1. Decide the version ([upgrading.md](upgrading.md)); check existing tags with `git tag -l 'v*' --sort=version:refname`.
2. Update `version` and the `CHANGELOG.md` heading in one commit.
3. Clean checkout, `npm ci`, the full check above; CI green on `main`.
4. `npm pack` and inspect the tarball: `dist/`, `src/`, `docs/`, `README.md`, `LICENSE`, `CHANGELOG.md`.
5. Tag `v<version>`, publish with the maintainers' credentials, create the GitHub release.
6. Never move, delete or re-create a tag; never re-publish a version.
