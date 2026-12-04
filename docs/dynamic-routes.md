# Dynamic routes (deep dive)

**What this is.** Everything about `exponentialPaths()`: one built page per content object, its params, its Markdown
content, links between pages, and every check that stops a build. **When to use it.** Article pages, product pages,
any page per content object.

Quick example:

```ts
// articles/[slug].paths.ts
import { exponentialPaths } from '@exponentialcms/vitepress';

export default {
  paths: () =>
    exponentialPaths<{ name: string; body: { xml: string } | null }>({
      client,
      parentId: 89,
      classes: ['ng_article'],
      selection: 'name ... on ng_article { body { xml } }',
      richText: (node) => node.body,
      params: (node) => ({ title: node.name }),
    }),
};
```

## How VitePress uses it

A page file with a parameter in its name (`articles/[slug].md`) is a template. Next to it, `articles/[slug].paths.ts`
exports `{ paths() }`, which returns the routes: `[{ params, content? }]`. VitePress builds one page per route,
`articles/<slug>.html`, with `$params` in the page and `content` at `<!-- @content -->` of the template.

```md
<!-- articles/[slug].md -->
---
outline: deep
---

# {{ $params.title }}

<!-- @content -->
```

## What `exponentialPaths()` returns

For each content of the walk, in walk order:

| Field | Value |
|---|---|
| `params.contentId` | the content object id (unless your `params` replaces it) |
| `params.locationId` | the location id the walk reached it by, or `null` (unless replaced) |
| `params.<yours>` | what `params(node)` returns |
| `params[param]` | the slug: always this package's, never replaced |
| `content` | `richTextMarkdown(richText(node), { resolveLink, headingOffset })`, or `''` without `richText` |

A node whose slug is `null` or `undefined` (your `slug` function's choice) gets no route.

## Params in the page

Params are JSON in the built page. Use them for what the template shows (`title`, `date`, `image`) and keep them
small: everything in `params` is in the page source.

```md
# {{ $params.title }}

<p class="date">{{ $params.date }}</p>
```

The template is **your** file, compiled by Vue: `{{ $params.title }}` there is interpolation of a value (escaped by
Vue), which is safe. Content text never reaches the template: it is in `content`, inside `v-pre`.

## The content

`content` is the rich text as Markdown, made safe for VitePress (see [safe-markdown.md](safe-markdown.md)):

```text
::: v-pre
Mobility work keeps joints **healthy**. Read [the fitness intro](/fitness) first.

# Warm up

Two minutes of easy movement.
:::
```

Use `headingOffset: 1` when your template has its own `#` title, so the article's headings start at `##`.

## Links inside rich text

Rich text links name content by node id, object id, remote id or a URL id. Turn them into addresses of your built
site with `resolveLink`:

```ts
import { exponentialPaths } from '@exponentialcms/vitepress';

// node id -> slug of the page built for it, from a first walk
const byNode = new Map<number, string>();

export default {
  async paths() {
    const routes = await exponentialPaths<{ name: string; body: { xml: string } | null }>({
      client,
      parentId: 89,
      classes: ['ng_article'],
      selection: 'name ... on ng_article { body { xml } }',
      richText: (node) => node.body,
      resolveLink: (link) => {
        if (link.nodeId === undefined) return undefined; // keep the link's own href
        const slug = byNode.get(link.nodeId);
        return slug ? `/articles/${slug}` : null; // no page for it: plain text
      },
    });
    return routes;
  },
};
```

`resolveLink` runs while the routes are made, so a map filled by an earlier walk (for example the data loader's) is
what it can use. Returning `undefined` keeps the link's own `href`; `null` turns the link into text. Embedded objects
(`<embed>`) are left out of Markdown.

## Checks that stop the build

| Error | Cause |
|---|---|
| `TypeError: <param> is not a route parameter name` | `param` is not an identifier |
| `"<slug>" is not one safe path segment (content <id>)` | your `slug` returned a path, upper case, a space, `..` or an empty string |
| `content <a> and <b> would both be published at <slug>` | two nodes share a slug; the default slug is the last alias segment, so this happens with `depth` above 1 |
| `the params of content <id> hold the VitePress marker __VP_PARAMS_; refused` | a param value or key contains `__VP_PARAMS_` |
| `the params of content <id> are nested too deeply` | params nested deeper than 32 levels |
| a walk error | see [errors-and-retries.md](errors-and-retries.md) |
| `XmlParseError` | a rich text field holds XML that does not parse |

## Several paths files

One paths file per template. Two templates over overlapping content (`/articles/[slug]` and `/print/[slug]`) each
walk the folder; share a cached walk as in [data-loaders.md](data-loaders.md#several-loaders), then build both lists
from it with the exported helpers (`safeSlug`, `richTextMarkdown`).
