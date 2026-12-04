# 01: A data loader

**Shows:** `defineExponentialLoader()`, `ExponentialDataLoader`, the `transform` option, and what the walked nodes
hold without it.

```bash
npm run build && npm run examples -- 01
```

In a VitePress project this is the default export of a `*.data.ts` file; a page imports `data` from it. VitePress
calls `load()` once per build (and on each load in the dev server) and serializes the result into the page as JSON,
so return only what pages show. See [docs/data-loaders.md](../../docs/data-loaders.md).
