# @exponentialcms/vitepress

[VitePress](https://vitepress.dev) integration for the [Exponential CMS](https://github.com/se7enxweb/exponential): a
data loader for `*.data.ts` files and the routes of `[slug].paths.ts` files, with rich text as Markdown that
VitePress cannot compile as a Vue template. Both read every page with cursors and fail the build when the walk is
incomplete. TypeScript, ESM and CommonJS, Node 20+, no runtime dependencies, no import of `vitepress`.

> Status: 1.0.0, not published yet. Peers: `@exponentialcms/client`, `@exponentialcms/query`, `@exponentialcms/richtext`.

```sh
npm install @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/vitepress
```

## Quick start

```ts
// .vitepress/exponential.ts
import { createClient } from '@exponentialcms/client';
export const client = createClient({ url: 'https://www.example.com', siteaccess: 'site' });
```

```ts
// articles.data.ts
import { defineExponentialLoader } from '@exponentialcms/vitepress';
import { client } from './.vitepress/exponential';

export default defineExponentialLoader<{ name: string }, { name: string; link: string }[]>({
  client,
  parentId: 89,
  classes: ['ng_article'],
  depth: 3,
  selection: 'name',
  transform: (nodes) => nodes.map((n) => ({ name: n.name, link: `/articles/${n.urlAlias?.split('/').pop()}` })),
});
```

```ts
// articles/[slug].paths.ts
import { exponentialPaths } from '@exponentialcms/vitepress';
import { client } from '../.vitepress/exponential';

export default {
  paths: () =>
    exponentialPaths<{ name: string; body: { xml: string } }>({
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

## API

| Export | What it does |
|---|---|
| `defineExponentialLoader({ client, parentId, selection, classes?, depth?, language?, pageSize?, maxPages?, sortField?, sortOrder?, transform? })` | `{ watch: [], load() }` for a `*.data.ts` file |
| `exponentialPaths({ ...walk options, param?, slug?, richText?, params?, resolveLink?, headingOffset? })` | `Promise<[{ params, content }]>` for a `[slug].paths.ts` file |
| `richTextMarkdown(value, renderOptions)` | rich text (XML, `{ xml }` or a document) as VitePress-safe Markdown |
| `vitepressSafeMarkdown(markdown)` | braces escaped outside code, wrapped in a `::: v-pre` container |
| `safeSlug(urlAlias)` | safe path segments of a URL alias, or `null` |

## Security

- VitePress compiles Markdown as a Vue template: `{{ ... }}` in content would run. The content of a route is wrapped in
  a `v-pre` container (its fence is longer than any run of colons in the text, so the text cannot close it), and
  braces outside code blocks are escaped. `<` in text is escaped by the rich text renderer, so no `<script>` or
  `<style>` block can come from content.
- Slugs are one safe segment (`a-z 0-9 . _ -`, never `..`); a `slug` function returning anything else stops the build.
  Two nodes with the same slug stop the build as well.
- A walk that cannot reach the end throws; the build fails instead of publishing a partial site.
- Values travel as GraphQL variables; selections are checked with `checkSelection`.
- Use an anonymous client for public content; a key belongs in the build's environment only.

More in [docs/guide.md](docs/guide.md).

## License

GNU General Public License v2.0 or (at your option) any later version. Copyright (C) Exponential Foundation and 7x.
