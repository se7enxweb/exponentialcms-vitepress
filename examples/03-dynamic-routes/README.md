# 03: Dynamic routes

**Shows:** `exponentialPaths()`, `ExponentialPathsOptions` (`richText`, `params`, `resolveLink`, `headingOffset`),
`ExponentialRoute`.

```bash
npm run build && npm run examples -- 03
```

In a VitePress project the routes are returned by the `paths()` of `articles/[slug].paths.ts`, and
`articles/[slug].md` is the page template:

```md
# {{ $params.title }}

<!-- @content -->
```

VitePress builds one page per route: `$params` holds the params, and `<!-- @content -->` is replaced by the route's
`content`. See [docs/dynamic-routes.md](../../docs/dynamic-routes.md).
