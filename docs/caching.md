# Caching

**What this is.** Where caching happens for a VitePress site built from Exponential, and where it does not. **When to
use it.** Planning freshness, build times and CDN settings.

Quick example: the built site is the cache. Content becomes visible when the next build runs:

```bash
npx vitepress build   # reads every walk once, writes static files
```

## The layers

| Layer | What it keeps | How it is refreshed |
|---|---|---|
| the built site (`.vitepress/dist`) | every page and every loader's data | a new build ([rebuilds.md](rebuilds.md)) |
| your host's CDN | the built files | the host replaces them on deploy |
| the dev server | a loader's data until it reloads | restart, or touch the `*.data.ts` file |
| Exponential's response cache | answers of **persisted** queries only | publishes expire it |

## Nothing cached between requests of a build

This package keeps nothing: each `load()` and each `paths()` runs its own walk. A walk sends ad-hoc queries (`POST`
with the query text), which Exponential never keeps in its response cache, so every build reads current content.

If two files walk the same folder, share one walk per build as shown in
[data-loaders.md](data-loaders.md#several-loaders).

## Cache tags

Each answer carries `X-Exponential-Cache-Tags`, but a static build has no use for them: there is nothing to purge
between builds. A rebuild on webhook replaces purging. (The client still returns them from `execute()` if a custom
build step wants to decide whether a rebuild is needed.)

## HTTP caching of the built site

Built HTML can be cached by your CDN as long as a deploy replaces it. VitePress fingerprints its assets, so they can
be cached forever; HTML should be revalidated on each visit (`Cache-Control: public, max-age=0, must-revalidate`) so
a new deploy is visible at once. Configure this on your host.

## Proxies in front of Exponential

A cache in front of the CMS that keeps `POST /api/graphql` answers would make a walk see stale or repeated pages
("the server repeated the cursor"). The API answers ad-hoc queries with `Cache-Control: private, no-store`; make sure
no proxy rule overrides it.
