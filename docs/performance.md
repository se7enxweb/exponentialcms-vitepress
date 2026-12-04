# Performance

**What this is.** What a build costs, how to make it faster, and the limits on both sides. **When to use it.** Builds
take long, or the site answers `COMPLEXITY_LIMIT` or rate limits.

Quick example, fewer requests with a larger page (up to the server's 100):

```ts
import { defineExponentialLoader } from '@exponentialcms/vitepress';

export default defineExponentialLoader({ client, parentId: 89, classes: ['ng_article'], depth: 3, selection: 'name', pageSize: 100 });
```

## What a build costs

| Walks | Requests |
|---|---|
| one loader over N items | `ceil(N / pageSize)` |
| one paths file over N items | `ceil(N / pageSize)` |
| a loader and a paths file over the same folder | twice as many, unless you share the walk |

Each request is an uncached ad-hoc query; the server batches loading inside it (50 articles with relations cost
about a dozen SQL statements), so a few large pages are much cheaper than many small ones.

## Faster builds

1. **`pageSize` up to 100** (the server's `MaxListLimit`): fewer round trips.
2. **Narrow the walk** with `classes` and `depth`.
3. **Select only what you use.** Rich text (`body { xml }`) is the largest field; read it only in the paths file.
4. **Share a walk** between a loader and a paths file of the same folder (see
   [data-loaders.md](data-loaders.md#several-loaders)).
5. **Rendering Markdown** is cheap: about a third of a millisecond for an ordinary article.

## Limits

| Limit | Default | Symptom | Remedy |
|---|---|---|---|
| `MaxComplexity` | 1000 | `COMPLEXITY_LIMIT`: each field counts once per item of the page | lower `pageSize` for a rich selection |
| `MaxListLimit` | 100 | a larger `pageSize` is lowered; more requests than expected | none needed |
| `RateLimitAnonymous` | 120 per minute per IP | `ExponentialRateLimitError` on shared CI runners | a key (600 per minute) or a higher limit |
| `maxPages` | 10 000 | "more than N pages" | raise it for very large subtrees |

## The size of the built site

Loader data is inlined into the pages that import it. A loader that returns every field of 2 000 articles makes every
page that imports it large: return only what is shown (see [data-loaders.md](data-loaders.md#transform)).
