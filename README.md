# @exponentialcms/vitepress

[![CI](https://github.com/se7enxweb/exponentialcms-vitepress/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-vitepress/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-vitepress/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-vitepress/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md) ![npm: not published yet](https://img.shields.io/badge/npm-not%20published%20yet-lightgrey)

[VitePress](https://vitepress.dev) integration for the [Exponential CMS](https://github.com/se7enxweb/exponential): a
data loader for `*.data.ts` files and the routes of `[slug].paths.ts` files, with rich text as Markdown that
VitePress cannot compile as a Vue template. Both read every page with cursors and fail the build when the walk is
incomplete. TypeScript, ESM and CommonJS, Node 20+, no runtime dependencies, no import of `vitepress`.

> Status: 1.0.0, not published yet. Peers: `@exponentialcms/client`, `@exponentialcms/query`, `@exponentialcms/richtext`.

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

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
  Two nodes with the same slug stop the build as well. The default slug is the last segment of the alias, so with
  `depth` above 1 two pages in different folders (`news/2024/summary`, `news/2025/summary`) collide: give a `slug`
  function that includes more of the alias (joined with `-`), or one paths file per folder.
- VitePress reads the raw page text for `<!-- @include: path -->` (which pastes a file of the build machine into the
  page) and `<<< path` (which imports a file as code) before it parses Markdown, inside code blocks too. Every `<!--`
  and every line-leading `<<<` of the content is broken with a zero-width space, so content can never include a file.
- Route params that hold VitePress's internal marker `__VP_PARAMS_` are refused; the marker is broken in content.
- A walk that cannot reach the end throws; the build fails instead of publishing a partial site.
- Values travel as GraphQL variables; selections are checked with `checkSelection`.
- Use an anonymous client for public content; a key belongs in the build's environment only.

More in [docs/security.md](docs/security.md) and [docs/safe-markdown.md](docs/safe-markdown.md).

## Features

- **Data loaders** for `*.data.ts` files: every content below a node, read with cursors, turned into what pages show.
- **Dynamic routes** for `[slug].paths.ts` files: one page per content, with params and the rich text as Markdown.
- **Safe Markdown**: content can never run as a Vue expression, include a file, import code, or end VitePress's params
  block.
- **Safe slugs**: one segment of `a-z 0-9 . _ -`, never `..`; collisions stop the build.
- **Complete or nothing**: a walk that cannot reach the end fails the build instead of publishing pages missing.
- **No VitePress import**, no runtime dependencies; ESM and CommonJS with types.

## Compatibility

| | Supported | Tested in CI |
|---|---|---|
| Node.js | 20, 22, 24 | yes |
| VitePress | 1.x (optional peer) | no: VitePress is not installed; the examples call what the files export, as VitePress does |
| `@exponentialcms/client`, `-query`, `-richtext` | 1.x | yes |
| Exponential | 6.0 and later, GraphQL API on | daily live job |

## Documentation

Start at **[docs/README.md](docs/README.md)**: reading paths for beginners, framework developers, operations and
maintainers.

| | |
|---|---|
| [Getting started](docs/getting-started.md), [Installation](docs/installation.md), [Configuration](docs/configuration.md) | first steps, every option |
| [Data loaders](docs/data-loaders.md), [Dynamic routes](docs/dynamic-routes.md), [Slugs](docs/slugs.md), [Safe Markdown](docs/safe-markdown.md), [Rebuilds](docs/rebuilds.md) | deep dives |
| [API reference](docs/api-reference.md) | every export, generated from the source |
| [Errors](docs/errors-and-retries.md), [Troubleshooting](docs/troubleshooting.md), [FAQ](docs/faq.md) | help |
| [Security](docs/security.md), [Performance](docs/performance.md), [Testing](docs/testing.md), [Languages](docs/i18n.md) | guides |
| [Exponential background](docs/exponential-background.md), [Glossary](docs/glossary.md), [Upgrading](docs/upgrading.md), [Maintainers](docs/maintainers.md) | reference |
| [Examples](examples/README.md) | 9 runnable programs |

## Development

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
