# Getting started

**What this is.** A guided first hour with `@exponentialcms/vitepress`: from an empty VitePress project to a list of
articles and one page per article, built from an Exponential site. **When to use it.** You have (or want) a VitePress
site and the content lives in Exponential. Each step builds on the one before; stop when you have what you need.

Quick example, a list of article names in a `*.data.ts` file:

```ts
// articles.data.ts
import { defineExponentialLoader } from '@exponentialcms/vitepress';
import { client } from './.vitepress/exponential';

export default defineExponentialLoader<{ name: string }, string[]>({
  client,
  parentId: 89,
  selection: 'name',
  transform: (nodes) => nodes.map((n) => n.name),
});
```

## Before you start

| You need | Why | Check |
|---|---|---|
| Node.js 20 or later | VitePress and this package run in Node at build time | `node --version` |
| A VitePress 1.x project | the loaders and paths files are VitePress features | `npx vitepress --version` |
| An Exponential 6 site with the GraphQL API on | the content comes from `/api/graphql` | `curl -s https://<host>/api/graphql -H 'Content-Type: application/json' -d '{"query":"{siteaccess{name}}"}'` |
| The node id of the folder your pages come from | `parentId` | the administration shows it on the node's page |

No site yet? Every step also works against the mock content tree of [`examples/_mock/tree.ts`](../examples/_mock/tree.ts);
see [testing.md](testing.md).

## Step 1: install

```bash
npm install @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/vitepress
```

The three other packages are peers: this package uses your copies of them. More in [installation.md](installation.md).

## Step 2: one client for the whole build

Loaders and paths files run in Node, at build time and in the dev server, never in the browser. Put the client in a
module they share:

```ts
// .vitepress/exponential.ts
import { apiKey, createClient } from '@exponentialcms/client';

const key = process.env['EXPONENTIAL_API_KEY'];
export const client = createClient({
  url: process.env['EXPONENTIAL_URL'] ?? 'https://www.example.com',
  siteaccess: 'site',
  ...(key ? { auth: apiKey(key) } : {}),
});
```

Without a key the build reads what the anonymous user may read, which is usually exactly what a public site should
show. See [authentication.md](authentication.md).

## Step 3: a data loader

```ts
// articles.data.ts
import { defineExponentialLoader } from '@exponentialcms/vitepress';
import { client } from './.vitepress/exponential';

export interface Card {
  name: string;
  link: string;
}

export default defineExponentialLoader<{ name: string }, Card[]>({
  client,
  parentId: 89,
  classes: ['ng_article'],
  depth: 3,
  selection: 'name',
  transform: (nodes) => nodes.map((n) => ({ name: n.name, link: `/articles/${n.urlAlias?.split('/').pop() ?? n.id}` })),
});
```

A page imports its data:

```vue
<script setup lang="ts">
import { data as articles } from './articles.data';
</script>

<ul>
  <li v-for="a of articles" :key="a.link"><a :href="a.link">{{ a.name }}</a></li>
</ul>
```

`load()` walks every content below node 89 (page by page with cursors), and the result is written into the built page
as JSON. Details: [data-loaders.md](data-loaders.md).

## Step 4: one page per article

Two files: the routes, and the page template.

```ts
// articles/[slug].paths.ts
import { exponentialPaths } from '@exponentialcms/vitepress';
import { client } from '../.vitepress/exponential';

export default {
  paths: () =>
    exponentialPaths<{ name: string; body: { xml: string } | null }>({
      client,
      parentId: 89,
      classes: ['ng_article'],
      depth: 3,
      selection: 'name ... on ng_article { body { xml } }',
      richText: (node) => node.body,
      params: (node) => ({ title: node.name }),
    }),
};
```

```md
<!-- articles/[slug].md -->
# {{ $params.title }}

<!-- @content -->
```

Each route's `content` is the article's rich text as Markdown, inside a `::: v-pre` container so Vue never compiles
it. Details: [dynamic-routes.md](dynamic-routes.md) and [safe-markdown.md](safe-markdown.md).

## Step 5: build

```bash
npx vitepress build
```

If a walk cannot reach the end (the site is down, the tree changed during the build, a page limit), the build
**fails**. That is on purpose: a site with pages silently missing is worse than yesterday's site. See
[errors-and-retries.md](errors-and-retries.md).

## Step 6: rebuild when content changes

A VitePress site is static. Point a webhook of the Exponential site at a small function that verifies the signature
and calls your host's build hook. See [rebuilds.md](rebuilds.md).

## Where next

| You want to | Read |
|---|---|
| choose slugs, avoid collisions | [slugs.md](slugs.md) |
| link between pages | [dynamic-routes.md](dynamic-routes.md#links-inside-rich-text) |
| several languages | [i18n.md](i18n.md) |
| understand why content cannot run code | [security.md](security.md) |
| every option | [configuration.md](configuration.md) |
| every export | [api-reference.md](api-reference.md) |
| copy-paste programs | [examples/](../examples/README.md) |
