# 02: Walk options

**Shows:** `ExponentialWalkOptions`: `parentId`, `selection`, `classes`, `depth`, `language`, `pageSize`, `maxPages`,
`sortField`, `sortOrder`, `signal` (cancelling a walk), and the checks that run before anything is sent.

```bash
npm run build && npm run examples -- 02
```

The loader and the paths take the same walk options. Every option goes to the server as a GraphQL variable; the
selection is checked (no comment, no block string, balanced braces, no operation keyword) and `urlAlias` is always
added to it. See [docs/configuration.md](../../docs/configuration.md).
