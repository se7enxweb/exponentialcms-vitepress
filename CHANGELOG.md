# Changelog

## 1.0.0 (not released yet)

- Added: A `signal` option on the walk of `defineExponentialLoader()` and `exponentialPaths()`: it reaches every request,
  is checked before each page, and an aborted walk returns nothing partial.
- Updated: documentation: a guide per topic, deep dives on data loaders, dynamic routes, slugs, safe Markdown and
  rebuilds, an API reference generated from TSDoc with an example for every export, and 9 runnable examples against a
  mock content tree; CI type-checks every code block of the documentation and runs the examples.
- Added: `defineExponentialLoader()` for `*.data.ts` files, on `collectChildren` (an incomplete walk fails the build).
- Added: `exponentialPaths()` for `[slug].paths.ts` files: safe one-segment slugs, params, rich text as Markdown in a
  `v-pre` container with escaped braces.
- Added: `richTextMarkdown()`, `vitepressSafeMarkdown()`, `safeSlug()`.
- Updated: content can never trigger VitePress includes or code imports (`<!--` and line-leading `<<<` broken
  everywhere, code included), leading colons are escaped, and route params holding `__VP_PARAMS_` are refused;
  `vitepress` is an optional peer.
