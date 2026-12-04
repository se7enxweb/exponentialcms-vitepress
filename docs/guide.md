# Guide: Exponential with VitePress

**What this is.** The one-page tour of `@exponentialcms/vitepress`: setup, data loaders, dynamic routes, why content
sits in `v-pre`, rebuilds and the common errors. **When to use it.** A quick read before the deep dives:
[getting-started.md](getting-started.md), [data-loaders.md](data-loaders.md), [dynamic-routes.md](dynamic-routes.md),
[slugs.md](slugs.md), [safe-markdown.md](safe-markdown.md), [rebuilds.md](rebuilds.md).

Quick example, a page per article:

```ts
// articles/[slug].paths.ts
import { exponentialPaths } from '@exponentialcms/vitepress';

export default { paths: () => exponentialPaths({ client, parentId: 89, selection: 'name' }) };
```

## Setup

Put the client into a module the loaders share. Loaders and paths files run in Node at build time (and in the dev
server), never in the browser, so a key from the environment is fine there:

```ts
// .vitepress/exponential.ts
import { apiKey, createClient } from '@exponentialcms/client';
const key = process.env.EXPONENTIAL_API_KEY;
export const client = createClient({ url: process.env.EXPONENTIAL_URL ?? 'https://www.example.com', siteaccess: 'site', ...(key ? { auth: apiKey(key) } : {}) });
```

What a loader returns is serialized into the client bundle: return only what pages show, never a key or a token.

## Data loaders

```ts
import { defineExponentialLoader } from '@exponentialcms/vitepress';

export default defineExponentialLoader<{ name: string; modified: string | null }, { name: string; link: string }[]>({
  client,
  parentId: 89,
  selection: 'name modified',
  transform: (nodes) => nodes.map((n) => ({ name: n.name, link: `/articles/${n.urlAlias?.split('/').pop() ?? n.id}` })),
});
```

```vue
<script setup>
import { data as articles } from './articles.data';
</script>
<ul><li v-for="a of articles"><a :href="a.link">{{ a.name }}</a></li></ul>
```

`watch` is empty: the data comes from the site, not from files. In the dev server, reload the page to read again.

## Dynamic routes

`exponentialPaths()` returns one route per content:

- `params.slug`: the last segment of the safe URL alias (`showcase/article-test` -> `article-test`), or the location id
  when there is no alias. Give `slug: (node) => ...` for another rule; it must return one safe segment, or `null` to
  leave the node out. Use `param: 'page'` for a `[page].paths.ts` file.
- `params.contentId`, `params.locationId`, and whatever `params: (node) => ({ ... })` returns.
- `content`: the rich text of `richText: (node) => node.body` as Markdown, placed at `<!-- @content -->`.

Two nodes with the same slug stop the build with a message naming both: use a `slug` function that includes more of
the alias, or a folder per parent.

### Links and embeds

Links into the site need `resolveLink` (`(l) => (l.nodeId ? `/node/${l.nodeId}` : null)`). Embeds are left out of
Markdown.

## Why v-pre

VitePress turns each Markdown page into a Vue component. Text like `{{ secret }}` in an article would be evaluated,
and HTML in Markdown is passed to Vue's compiler. The content of a route therefore:

1. is Markdown from `@exponentialcms/richtext`, which escapes `<`, `>`, `*`, `_` and the other Markdown characters in
   text, so no HTML (and no `<script>` block) can come from it;
2. has `{` and `}` escaped outside code blocks (`\{` renders as `{`);
3. sits in a `::: v-pre` container, so Vue does not compile it at all. The container's fence is one colon longer than
   the longest run of colons at the start of any line, so content cannot close it, and a colon at the start of a text
   line is escaped;
4. has every `<!--` and every line-leading `<<<` broken with a zero-width space, code blocks included. VitePress looks
   for `<!-- @include: path -->` and `<<< path` in the raw text before parsing, and either would paste a file from the
   build machine into the page. The zero-width space is invisible, so code examples still read the same.

Code blocks keep their text; VitePress renders fences with `v-pre` itself.

## Revalidation with webhooks

A VitePress site is rebuilt, not revalidated. Point the site's webhook at a function that checks the signature with
`createWebhookReceiver()` of the client (read the body raw) and starts the build of your host.

## Troubleshooting

- "repeated the cursor" / "more than N pages": the tree changed during the build, or `maxPages` is too low.
- "would both be published at": two nodes share the last alias segment; use a `slug` function.
- "is not one safe path segment": your `slug` function returned a path or a character outside `a-z 0-9 . _ -`.
- `Cannot query field ... on type "Content"`: class fields belong into an inline fragment (`... on ng_article { }`).
- The page shows `\{`: the Markdown was inserted somewhere that is not Markdown; use `<!-- @content -->`.
