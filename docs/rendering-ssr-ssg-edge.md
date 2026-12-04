# SSG, SSR and the edge with VitePress

**What this is.** Where this package's code runs: VitePress is a static site generator, so everything happens at build
time; nothing runs per request. **When to use it.** Choosing VitePress for Exponential content, and understanding
what the dev server, the build and the browser each see.

Quick example, the three moments of a VitePress site:

```text
npx vitepress dev     -> loaders and paths run in Node, on demand, while you edit
npx vitepress build   -> loaders and paths run once each, every page is written as HTML + JS
browser               -> the built files only; no request to Exponential, unless your own Vue code makes one
```

## Static generation (the normal case)

| Step | What happens |
|---|---|
| VitePress reads `[slug].paths.ts` | `exponentialPaths()` walks the folder; each route becomes one page |
| VitePress renders each page | the page template, with `$params` and the route's `content` at `<!-- @content -->` |
| VitePress loads `*.data.ts` imported by pages | `load()` walks the folder; its JSON goes into the bundle |
| output | `.vitepress/dist`: HTML, JS, assets; deploy it anywhere static |

A build makes `requests = sum over walks of ceil(items / pageSize)` requests, plus retries.

## The dev server

`vitepress dev` runs the same files in Node. A data loader runs when its data is first imported; `watch` is empty, so
it does not run again until the dev server restarts (or you touch the data file). A paths file runs when VitePress
needs the routes. Content edited in the CMS appears after a restart.

## Server-side rendering per request

VitePress has none: a page is the same for every visitor. Use a framework with request-time rendering
(`@exponentialcms/next`, `-nuxt`, `-sveltekit`, `-astro` in hybrid mode) for pages that must differ per visitor or be
current to the second.

## The edge

Nothing of this package runs at the edge. A built VitePress site is static files, which every edge network serves
well. If a few pages must be fresher than the last build, render them client-side from your own Vue component with
`@exponentialcms/client` (anonymous, with CORS on the site), and keep the rest static.

## Previews of drafts

A static build shows published content only. Editors who want to see a draft as it will look need either a
second, private build with a key that may read drafts (rarely worth it), or a framework with request-time rendering
and preview routes.

## Choosing

| You need | Choose |
|---|---|
| documentation, handbooks, a blog, mostly-static marketing pages | VitePress with this package |
| content current to the second, per-visitor pages, previews | a request-time framework |
| both | VitePress for the bulk, client-side components for the live parts |
