# Installation

**What this is.** How to add `@exponentialcms/vitepress` and its peers to a VitePress project with each package
manager, and what each runtime needs. **When to use it.** Setting up a project.

Quick example:

```bash
npm install @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/vitepress
```

## Package managers

| Tool | Command |
|---|---|
| npm | `npm install @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/vitepress` |
| pnpm | `pnpm add @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/vitepress` |
| Yarn | `yarn add @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/vitepress` |
| Bun | `bun add @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/vitepress` |
| Deno | `deno add npm:@exponentialcms/client npm:@exponentialcms/query npm:@exponentialcms/richtext npm:@exponentialcms/vitepress` |

## Peers

| Peer | Range | Why |
|---|---|---|
| `@exponentialcms/client` | `^1.0.0` | the client you pass as `client` (only its `request()` is used) |
| `@exponentialcms/query` | `^1.0.0` | the cursor walk (`collectChildren`) and the selection check |
| `@exponentialcms/richtext` | `^1.0.0` | rich text to Markdown (`toMarkdown`) |
| `vitepress` | `^1.0.0`, optional | this package never imports it; VitePress imports your loader and paths files |

The package itself has no runtime dependencies. Use a current `@exponentialcms/richtext`: older commits passed `(`
and `)` of link addresses through unencoded, so an address with a `)` ended a Markdown link early.

### Before the first npm release

Until 1.0.0 is on the npm registry, install from GitHub. The packages build themselves on install (`prepare`):

```bash
npm install github:se7enxweb/exponentialcms-client github:se7enxweb/exponentialcms-query \
  github:se7enxweb/exponentialcms-richtext github:se7enxweb/exponentialcms-vitepress
```

Pin commits for reproducible builds: `github:se7enxweb/exponentialcms-vitepress#<commit>`.

## Runtimes

| Runtime | Version | Tested in CI | Notes |
|---|---|---|---|
| Node.js | 20, 22, 24 | yes, every push | where VitePress builds |
| Bun, Deno 2 | current | no | VitePress builds under them run the same code; only standard APIs are used |
| VitePress | 1.x | no (not installed in CI) | the package returns the shapes VitePress documents for loaders and paths files |
| Browsers, edge runtimes | | n/a | nothing of this package runs there: loaders and paths run at build time |

## Module formats

| Import | Resolves to |
|---|---|
| `import { exponentialPaths } from '@exponentialcms/vitepress'` | `dist/esm/index.js` with types |
| `require('@exponentialcms/vitepress')` | `dist/cjs/index.js` with types |

VitePress loads `.vitepress/config.ts`, `*.data.ts` and `*.paths.ts` as ES modules; use `import`.

## TypeScript

The types work with `moduleResolution` `bundler` (what VitePress projects use), `node16` and `nodenext`. Loader and
paths files are type-checked by your editor and `vue-tsc`; VitePress itself strips types without checking them.
