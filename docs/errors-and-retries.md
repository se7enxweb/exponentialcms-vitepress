# Errors and retries

**What this is.** Every error that can stop a VitePress build using this package, what causes it, and what retries
happen on the way. **When to use it.** A build failed, or you want to know what can fail before going live.

Quick example, the build stops with a message that names the cause:

```text
Error: exponential: more than 200 pages below node 89
    at walkChildren (@exponentialcms/query)
    at load (articles.data.ts)
```

## The rule

**A walk that cannot reach the end throws, and the build fails.** The package never returns a partial list: a site
with pages silently missing (and lists without them) is worse than keeping yesterday's site, which your host keeps
serving when a build fails.

## Errors of the walk

| Message | Cause | Fix |
|---|---|---|
| `parentId is a node id (a positive integer)` (`TypeError`) | `parentId` is 0, negative or not an integer | fix the option |
| `pageSize is a positive integer` / `maxPages is a positive integer` / `depth is a positive integer` (`TypeError`) | a bad option | fix the option |
| `A selection names at least one field` / `may not hold a block string` / `may not hold a comment or an unclosed string` / `has unbalanced braces` / `is fields, not an operation` (`TypeError`) | the selection failed the check | write fields only, braces balanced |
| `exponential: node <id> cannot be read` | the parent does not exist in this siteaccess, or the user may not read it | check the id, the siteaccess, the build's user |
| `exponential: a page of the walk has no nodes or no pageInfo` | the answer is not a list answer (a proxy, an old server) | check the URL |
| `exponential: content <id> came twice at the same place (the tree changed during the walk)` | content moved or was published during the build | build again |
| `exponential: the server repeated the cursor <c>` | the list changed, or something cached an answer | build again; make sure no proxy caches `POST /api/graphql` |
| `exponential: the server said there is a next page but gave no cursor` | a broken answer | report it with the request id |
| `exponential: more than <n> pages below node <id>` | the subtree needs more than `maxPages` requests | raise `maxPages` or `pageSize`, or narrow `classes` and `depth` |

## Errors of the paths

| Message | Cause | Fix |
|---|---|---|
| `<param> is not a route parameter name` (`TypeError`) | `param` is not an identifier | `[slug].paths.ts` needs `param: 'slug'` |
| `"<slug>" is not one safe path segment (content <id>)` | your `slug` returned something else | see [slugs.md](slugs.md) |
| `content <a> and <b> would both be published at <slug>` | a slug collision | see [slugs.md](slugs.md#collisions) |
| `the params of content <id> hold the VitePress marker __VP_PARAMS_; refused` | a param holds VitePress's internal marker | remove that value |
| `the params of content <id> are nested too deeply` | params nested deeper than 32 levels | flatten them |
| `XmlParseError` (from `@exponentialcms/richtext`) | a rich text field holds XML that does not parse | fix the content in the administration |

## Errors of the client

Requests go through your `@exponentialcms/client`, so its errors pass through unchanged:

| Client error | Typical cause in a build |
|---|---|
| `ExponentialGraphQLError` with `VALIDATION` | a field of the selection does not exist (a class was changed, or a class field outside `... on <class> { }`) |
| `ExponentialGraphQLError` with `COMPLEXITY_LIMIT` | `pageSize` times the selection is too much: lower `pageSize` |
| `ExponentialGraphQLError` with `DISABLED` / `ExponentialHttpError` 404 | the API is off in that siteaccess |
| `ExponentialRateLimitError` | too many requests from the build's address |
| `ExponentialShieldChallengeError` | the request shield's browser check |
| `ExponentialNetworkError`, `ExponentialTimeoutError` | the site cannot be reached |

## Retries

This package retries nothing itself. Each request of a walk is a query, so the **client** retries it on network
errors, timeouts, 502/503/504 and short rate limits (3 attempts by default). A build that should ride out a deploy of
the CMS can raise them:

```ts
import { createClient } from '@exponentialcms/client';

export const client = createClient({
  url: 'https://www.example.com',
  retry: { attempts: 6, baseDelayMs: 500, maxDelayMs: 8_000 },
});
```

A walk does not resume: when one request finally fails, the walk throws and the build fails; the next build starts
again from the first page.

## Cancelling

Pass `signal` to cancel a walk. It reaches every request, so a request in flight stops, and it is checked before
each page. An aborted walk throws the signal's reason (or the client's `ExponentialAbortError` when a request was in
flight), and the loader or the paths return nothing partial: the build fails as for any other error. Without a
signal, a request that hangs ends at the client's `timeoutMs` (30 s by default), with retries.

```ts
import { exponentialPaths } from '@exponentialcms/vitepress';

const routes = await exponentialPaths({ client, parentId: 89, selection: 'name', signal: AbortSignal.timeout(120_000) });
```
