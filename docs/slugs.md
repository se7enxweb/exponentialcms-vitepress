# Slugs (deep dive)

**What this is.** How `exponentialPaths()` names pages, what `safeSlug()` does to a URL alias, how to avoid
collisions, and how to keep links and pages in step. **When to use it.** Choosing addresses for your built pages.

Quick example:

```ts
import { safeSlug } from '@exponentialcms/vitepress';

safeSlug('Showcase/Article Test');   // 'showcase/article-test'
safeSlug('Café/Crème brûlée');       // 'cafe/creme-brulee'
safeSlug('../../etc/passwd');        // 'etc/passwd'
safeSlug('');                        // null
```

## The default slug

Without a `slug` option, a route's slug is the **last segment** of `safeSlug(urlAlias)`
(`fitness/ten-minutes-of-mobility` gives `ten-minutes-of-mobility`), or the **location id** when nothing safe is left
(the root node, a non-Latin alias).

## `safeSlug(urlAlias)`

| Step | Example |
|---|---|
| split on `/` and `\` | `a\b` gives `a`, `b` |
| percent-decode each segment (a broken escape stays as it is) | `news%2F2026` gives `news/2026` |
| remove accents (NFKD) | `Crème` gives `Creme` |
| lower case | `Article` gives `article` |
| every run of other characters becomes `-` | `article test` gives `article-test`; `news/2026` (inside one segment) gives `news-2026` |
| collapse `--`, trim `-` and `.` at both ends | `--a..` gives `a` |
| at most 100 characters | |
| drop empty segments | `..` and `%2e%2e` disappear |
| nothing left | `null` |

So a slug can go into a permalink or a file name without leaving its directory.

## A slug function

`slug: (node) => ...` decides the slug. It must return **one** safe segment (`[a-z0-9_-][a-z0-9._-]*`, not `..`), or
`null`/`undefined` to give the node no page.

| Rule | Function |
|---|---|
| the whole alias, flattened | `(n) => safeSlug(n.urlAlias)?.replaceAll('/', '-')` |
| the content id | `(n) => String(n.id)` |
| the remote id (stable across moves) | `(n) => n.remoteId?.toLowerCase().replace(/[^a-z0-9_-]/g, '-')` |
| only some content | `(n) => (n.urlAlias?.startsWith('news/') ? safeSlug(n.urlAlias)?.split('/').pop() : null)` |

## Collisions

Two nodes with the same slug stop the build:

```text
exponential: content 401 and 402 would both be published at stretching
```

With `depth` above 1 the default slug collides as soon as two folders hold a page of the same name
(`fitness/2026/stretching`, `fitness/2025/stretching`). Choose one of:

1. a slug that keeps more of the alias (`fitness-2026-stretching`);
2. one paths file per folder (`fitness/2026/[slug].paths.ts` with `parentId` of that folder);
3. the content id.

A collision is never resolved silently: a page overwritten by another would be a page lost.

## Keeping links and pages in step

The data loader's links and the paths file's slugs must follow the same rule, or a list links to pages that do not
exist. Put the rule in one function:

```ts
// .vitepress/slug.ts
import { safeSlug, type ExponentialNode } from '@exponentialcms/vitepress';

export function articleSlug(node: ExponentialNode<unknown>): string | null {
  return safeSlug(node.urlAlias)?.replaceAll('/', '-') ?? null;
}
export function articleLink(node: ExponentialNode<unknown>): string {
  return `/articles/${articleSlug(node) ?? String(node.location?.id ?? node.id)}`;
}
```

## When content moves

A slug made from the URL alias changes when an editor renames or moves the content: the next build publishes the
page at the new address and the old address is gone. If old links matter, use a stable slug (the content id or
remote id), or keep a redirect list on your host.
