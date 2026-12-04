# 08: Builds that stop

**Shows:** the errors that stop a build instead of publishing a site with pages missing.

```bash
npm run build && npm run examples -- 08
```

| Message | Cause |
|---|---|
| `node <id> cannot be read` | the parent does not exist, or the user of the build may not read it |
| `the server repeated the cursor ...` | the list changed during the walk, or something cached a page |
| `more than <n> pages below node <id>` | the subtree is larger than `maxPages * pageSize` |
| `content <id> came twice at the same place` | the tree changed during the walk |
| a client error (`ExponentialGraphQLError`, network, timeout) | the query or the site failed; see the client's docs |

See [docs/errors-and-retries.md](../../docs/errors-and-retries.md).
