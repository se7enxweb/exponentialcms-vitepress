# Changelog

## 1.0.0 (not released yet)

- Added: `defineExponentialLoader()` for `*.data.ts` files, on `collectChildren` (an incomplete walk fails the build).
- Added: `exponentialPaths()` for `[slug].paths.ts` files: safe one-segment slugs, params, rich text as Markdown in a
  `v-pre` container with escaped braces.
- Added: `richTextMarkdown()`, `vitepressSafeMarkdown()`, `safeSlug()`.
