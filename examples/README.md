# Examples

**What this is.** Runnable programs that cover every export of `@exponentialcms/vitepress`. Each runs against the
mock content tree in [`_mock/tree.ts`](_mock/tree.ts) (a mock site that answers the cursor walk like Exponential),
asserts what it prints, and runs in CI. **When to use it.** Copy the one closest to your need.

Quick example, run them all:

```bash
npm ci && npm run build && npm run examples
```

Run one by its number: `npm run examples -- 03`.

| # | Example | Shows |
|---|---|---|
| 01 | [data-loader](01-data-loader/) | `defineExponentialLoader`, `ExponentialDataLoader`, `transform` |
| 02 | [walk-options](02-walk-options/) | `ExponentialWalkOptions`: classes, depth, language, pageSize, maxPages, sort; the checks |
| 03 | [dynamic-routes](03-dynamic-routes/) | `exponentialPaths`, `ExponentialPathsOptions`, `ExponentialRoute` |
| 04 | [slugs-and-params](04-slugs-and-params/) | `slug`, `param`, collisions, refusals, the params marker |
| 05 | [safe-markdown](05-safe-markdown/) | `vitepressSafeMarkdown` and each protection |
| 06 | [rich-text-markdown](06-rich-text-markdown/) | `richTextMarkdown`, `RichTextInput`, render options |
| 07 | [safe-slug](07-safe-slug/) | `safeSlug` on every kind of alias |
| 08 | [failing-builds](08-failing-builds/) | every error that stops a build |
| 09 | [build-simulation](09-build-simulation/) | the whole flow, written to files |

VitePress is not installed for the examples: they call what a `*.data.ts` or `*.paths.ts` file exports, as VitePress
does at build time. To use one against a real site, replace `fetch: tree.site.fetch` by nothing and set `url`; the
assertions then need your content.
