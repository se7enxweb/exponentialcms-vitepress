# 04: Slugs and params

**Shows:** the default slug, the `slug` and `param` options, leaving nodes out, the precedence of params, and every
refusal (collisions, unsafe segments, bad param names, the `__VP_PARAMS_` marker).

```bash
npm run build && npm run examples -- 04
```

| Situation | Result |
|---|---|
| no `slug` option | the last segment of `safeSlug(urlAlias)`, or the location id when there is no alias |
| `slug` returns `null` or `undefined` | the node gets no page |
| `slug` returns `a/b`, `..`, `Upper`, an empty string | the build stops: "is not one safe path segment" |
| two nodes get the same slug | the build stops: "content A and B would both be published at ..." |
| `param` is not an identifier | `TypeError` before anything is read |

See [docs/slugs.md](../../docs/slugs.md).
