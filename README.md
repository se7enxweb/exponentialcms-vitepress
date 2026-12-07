# @exponentialcms/vitepress

[![CI](https://github.com/se7enxweb/exponentialcms-vitepress/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-vitepress/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-vitepress/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-vitepress/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md)

[VitePress](https://vitepress.dev) integration for the [Exponential CMS](https://github.com/se7enxweb/exponential),
for developers who build documentation or content sites from Exponential: a data loader for `*.data.ts` files and the
routes of `[slug].paths.ts` files, with rich text as Markdown that VitePress cannot compile as a Vue template, and Vue
components for themes (`ExpRichText`, `ExpImage`) that render rich text and images without HTML strings. Loader and
routes read every page with cursors and fail the build when the walk is incomplete. TypeScript, ESM and CommonJS,
Node 20+, no runtime dependencies, no import of `vitepress`.

## Install

```bash
npm i @exponentialcms/vitepress @exponentialcms/client @exponentialcms/query @exponentialcms/richtext
```

> Not on npm yet: until the first release, install from GitHub instead:
> `npm i github:se7enxweb/exponentialcms-vitepress github:se7enxweb/exponentialcms-client github:se7enxweb/exponentialcms-query github:se7enxweb/exponentialcms-richtext`.

Peer dependencies: `@exponentialcms/client` ^1.0.0, `@exponentialcms/query` ^1.0.0, `@exponentialcms/richtext`
^1.0.0; `vitepress` ^1.0.0 and `vue` ^3.4.0 are optional (the root entry imports neither; the `/vue` entry needs
`vue`, which every VitePress site has). Exponential 6.0 or later with the GraphQL API switched on; the field `links`
of rich text needs Exponential 6.0.15 or later (main). More: [docs/installation.md](docs/installation.md).

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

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

### Rendering rich text and images in Vue

Markdown pages get the rich text from the routes above. Theme components and Vue pages render the fields themselves
with the components of `@exponentialcms/vitepress/vue`: Vue elements built from the parsed tree (no `v-html`), link
addresses checked, images with their size, `srcset`, `sizes` and lazy loading.

```ts
// .vitepress/theme/ArticleView.ts
import { defineComponent, h, type PropType } from 'vue';
import type { ImageValueLike } from '@exponentialcms/client';
import type { RichTextLink } from '@exponentialcms/richtext';
import { ExpImage, ExpRichText } from '@exponentialcms/vitepress/vue';

export default defineComponent({
  props: {
    body: { type: Object as PropType<{ xml: string | null; links?: RichTextLink[] }>, required: true },
    image: { type: Object as PropType<ImageValueLike | null>, default: null },
  },
  setup: (props) => () =>
    h('article', [
      h(ExpImage, { image: props.image, alias: 'i1200', srcSetAliases: ['i480', 'i1200'], sizes: '100vw', loading: 'eager' }),
      h(ExpRichText, { xml: props.body.xml, links: props.body.links, headingOffset: 1, resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined) }),
    ]),
});
```

More: [docs/vue-components.md](docs/vue-components.md).

## Features

- **Data loaders** for `*.data.ts` files: every content below a node, read with cursors, turned into what pages show.
- **Dynamic routes** for `[slug].paths.ts` files: one page per content, with params and the rich text as Markdown.
- **Safe Markdown**: content can never run as a Vue expression, include a file, import code, or end VitePress's params
  block.
- **Vue components** `ExpRichText` and `ExpImage` for themes and Vue pages: no HTML strings, safe links, responsive
  images.
- **Safe slugs**: one segment of `a-z 0-9 . _ -`, never `..`; collisions stop the build.
- **Complete or nothing**: a walk that cannot reach the end fails the build instead of publishing pages missing.
- **No VitePress import**, no runtime dependencies; ESM and CommonJS with types.

## API reference

Every export of both entry points with its full TSDoc and a type-checked example: [docs/api-reference.md](docs/api-reference.md).

| Export | What it does |
|---|---|
| `defineExponentialLoader({ client, parentId, selection, classes?, depth?, language?, pageSize?, maxPages?, sortField?, sortOrder?, transform? })` | `{ watch: [], load() }` for a `*.data.ts` file |
| `exponentialPaths({ ...walk options, param?, slug?, richText?, params?, resolveLink?, headingOffset? })` | `Promise<[{ params, content }]>` for a `[slug].paths.ts` file |
| `richTextMarkdown(value, renderOptions)` | rich text (XML, `{ xml }` or a document) as VitePress-safe Markdown |
| `vitepressSafeMarkdown(markdown)` | braces escaped outside code, wrapped in a `::: v-pre` container |
| `safeSlug(urlAlias)` | safe path segments of a URL alias, or `null` |
| `ExpRichText` (`/vue`) | a rich text as Vue elements: props `xml` or `document`, `links`, `resolveLink`, `link`, `embed`, `custom`, `headingOffset` |
| `ExpImage` (`/vue`) | an `<img>` of an image alias: props `image`, `alias`, `srcSetAliases`, `sizes`, `alt`, `loading` |
| `richTextNodes(document, renderers)` (`/vue`) | the Vue nodes of a rich text, for your own render functions |

## Configuration

The options in short; every option with its full description: [docs/configuration.md](docs/configuration.md).

| Function | Option | Type | Default |
|---|---|---|---|
| loader and paths | `client`, `parentId`, `selection` | client, `number`, `string` | (required) |
| loader and paths | `classes` | `string[]` | all classes |
| loader and paths | `depth` | `number` | `1` |
| loader and paths | `language` | `string` | the siteaccess's |
| loader and paths | `pageSize`, `maxPages` | `number` | `100`, `10000` |
| loader and paths | `sortField`, `sortOrder` | `SortField`, `SortOrder` | `PATH`, `ASC` |
| loader and paths | `signal` | `AbortSignal` | none |
| `defineExponentialLoader` | `transform` | `(nodes) => R \| Promise<R>` | none (the nodes are the data) |
| `exponentialPaths` | `param` | `string` | `'slug'` |
| `exponentialPaths` | `slug` | `(node) => string \| null \| undefined` | the last segment of `safeSlug(urlAlias)`, else the location id |
| `exponentialPaths` | `richText`, `params` | functions of the node | none |
| `exponentialPaths`, `richTextMarkdown` | `resolveLink`, `headingOffset` | as in `@exponentialcms/richtext` | none, `0` |
| `ExpRichText` | `xml` / `document` | `string \| null` / `RichTextDocument` | none (renders nothing) |
| `ExpRichText` | `links`, `resolveLink`, `link`, `embed`, `custom` | see the API reference | `<a>`, nothing, a `data-custom` wrapper |
| `ExpRichText` | `headingOffset` | `number` | `0` |
| `ExpImage` | `image`, `alias` | `ImageValueLike \| null`, `string` | (`alias` required) |
| `ExpImage` | `srcSetAliases`, `sizes`, `alt` | `string[]`, `string`, `string` | none, none, `''` |
| `ExpImage` | `loading` | `'lazy' \| 'eager'` | `'lazy'` |

## Errors

The package defines no error classes; it throws `TypeError` for bad options and `Error` (`exponential: ...`) when a
walk cannot be completed, and lets the errors of `@exponentialcms/client` through. A thrown error stops the build, on
purpose. More: [docs/errors-and-retries.md](docs/errors-and-retries.md).

| Error | Thrown by | When |
|---|---|---|
| `TypeError` | loader, paths | a bad option (`parentId`, `depth`, `pageSize`, `maxPages`, `param`), a selection that fails the check |
| `Error` (`exponential: ...`) | loader, paths | the parent cannot be read, the walk is incomplete (missing or repeated cursor, more than `maxPages` pages, content seen twice) |
| `Error` | paths | an unsafe or colliding slug, params holding `__VP_PARAMS_` or nested too deeply |
| `XmlParseError` (of `@exponentialcms/richtext`) | paths, `richTextMarkdown`, `ExpRichText` (during render) | the stored XML does not parse |
| `ExponentialGraphQLError`, `ExponentialHttpError`, `ExponentialNetworkError` ... (of `@exponentialcms/client`) | loader, paths | the request failed |

## Runtime compatibility

| Runtime | Supported | Tested in CI |
|---|---|---|
| Node.js 20, 22, 24 (the build) | yes | yes |
| VitePress 1.x | yes | not tested in CI: VitePress is not installed; the examples call what the loader and paths files export, as VitePress does |
| Vue 3.4 and later (`/vue`) | yes | yes, Vue 3.5 (the tests render the components with `vue/server-renderer`) |
| Browsers (the `/vue` components in a VitePress theme) | current | not tested in CI: plain Vue render functions and `<img>` attributes, no browser-specific API |
| Bun, Deno | not a target | no: VitePress builds run on Node.js |
| ESM and CommonJS | both, typed | yes |
| Exponential | 6.0 or later, GraphQL API on | yes, in the daily live integration job |

## Security

- VitePress compiles Markdown as a Vue template: `{{ ... }}` in content would run. The content of a route is wrapped in
  a `v-pre` container (its fence is longer than any run of colons in the text, so the text cannot close it), and
  braces outside code blocks are escaped. `<` in text is escaped by the rich text renderer, so no `<script>` or
  `<style>` block can come from content.
- Slugs are one safe segment (`a-z 0-9 . _ -`, never `..`); a `slug` function returning anything else stops the build.
  Two nodes with the same slug stop the build as well. The default slug is the last segment of the alias, so with
  `depth` above 1 two pages in different folders (`news/2024/summary`, `news/2025/summary`) collide: give a `slug`
  function that includes more of the alias (joined with `-`), or one paths file per folder.
- VitePress reads the raw page text for `<!-- @include: path -->` (which pastes a file of the build machine into the
  page) and `<<< path` (which imports a file as code) before it parses Markdown, inside code blocks too. Every `<!--`
  and every line-leading `<<<` of the content is broken with a zero-width space, so content can never include a file.
- Route params that hold VitePress's internal marker `__VP_PARAMS_` are refused; the marker is broken in content.
- A walk that cannot reach the end throws; the build fails instead of publishing a partial site.
- Values travel as GraphQL variables; selections are checked with `checkSelection`.
- `ExpRichText` and `ExpImage` build Vue elements from the parsed tree and never use `v-html` or `innerHTML`; text is
  never compiled as a template. Link addresses pass `safeHref` (only `http:`, `https:`, `mailto:`, `tel:` and paths),
  `target="_blank"` links get `rel="noopener noreferrer"`, and an image whose address is not safe renders nothing.
- Use an anonymous client for public content; a key belongs in the build's environment only, never in a theme
  component, which ends up in the browser bundle.

More in [docs/security.md](docs/security.md) and [docs/safe-markdown.md](docs/safe-markdown.md).

## Related packages

- [@exponentialcms/client](https://github.com/se7enxweb/exponentialcms-client): the GraphQL client, `imageAttributes()`, webhooks.
- [@exponentialcms/query](https://github.com/se7enxweb/exponentialcms-query): `collectChildren` and the selection checks the walk uses.
- [@exponentialcms/richtext](https://github.com/se7enxweb/exponentialcms-richtext): the rich text parser and Markdown renderer.
- [@exponentialcms/eleventy](https://github.com/se7enxweb/exponentialcms-eleventy), [@exponentialcms/docusaurus](https://github.com/se7enxweb/exponentialcms-docusaurus): the same content in other static site generators.

## Documentation

Start at **[docs/README.md](docs/README.md)**: reading paths for beginners, framework developers, operations and
maintainers.

| | |
|---|---|
| [Getting started](docs/getting-started.md), [Installation](docs/installation.md), [Configuration](docs/configuration.md) | first steps, every option |
| [Data loaders](docs/data-loaders.md), [Dynamic routes](docs/dynamic-routes.md), [Slugs](docs/slugs.md), [Safe Markdown](docs/safe-markdown.md), [Vue components](docs/vue-components.md), [Rebuilds](docs/rebuilds.md) | deep dives |
| [API reference](docs/api-reference.md) | every export, generated from the source |
| [Errors](docs/errors-and-retries.md), [Troubleshooting](docs/troubleshooting.md), [FAQ](docs/faq.md) | help |
| [Security](docs/security.md), [Performance](docs/performance.md), [Testing](docs/testing.md), [Languages](docs/i18n.md) | guides |
| [Exponential background](docs/exponential-background.md), [Glossary](docs/glossary.md), [Upgrading](docs/upgrading.md), [Maintainers](docs/maintainers.md) | reference |
| [Examples](examples/README.md) | 9 runnable programs |

Exponential itself: [doc.exponential.earth](https://doc.exponential.earth/) and
[github.com/se7enxweb/exponential](https://github.com/se7enxweb/exponential).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The checks CI runs:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run docs:check && npm run examples
```

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
