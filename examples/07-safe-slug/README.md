# 07: Safe slugs

**Shows:** `safeSlug()` on ordinary aliases, accents, escapes, traversal attempts, backslashes, empty and non-Latin
aliases, and the segment length limit.

```bash
npm run build && npm run examples -- 07
```

Each segment keeps only `a-z 0-9 . _ -`, is never `.` or `..`, never empty, and at most 100 characters. A non-Latin
alias leaves nothing, so `safeSlug` returns `null` and `exponentialPaths()` falls back to the location id. See
[docs/slugs.md](../../docs/slugs.md).
