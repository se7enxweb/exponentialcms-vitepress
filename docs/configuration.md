# Configuration reference

**What this is.** Every option of `@exponentialcms/vitepress`: the walk options both functions share, the loader
option, the paths options, and the arguments of the Markdown and slug helpers, each with type, default and an example.
**When to use it.** Whenever you set an option and want to know exactly what it does.

Quick example, every paths option set:

```ts
import { exponentialPaths, safeSlug } from '@exponentialcms/vitepress';

export default {
  paths: () =>
    exponentialPaths<{ name: string; body: { xml: string } | null }>({
      client,                                         // required
      parentId: 89,                                   // required
      selection: 'name ... on ng_article { body { xml } }', // required
      classes: ['ng_article'],
      depth: 3,
      language: 'eng-GB',
      pageSize: 50,
      maxPages: 200,
      sortField: 'PUBLISHED',
      sortOrder: 'DESC',
      param: 'slug',
      slug: (node) => safeSlug(node.urlAlias)?.replaceAll('/', '-'),
      richText: (node) => node.body,
      params: (node) => ({ title: node.name }),
      resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),
      headingOffset: 1,
    }),
};
```

## Walk options (`ExponentialWalkOptions`)

Taken by `defineExponentialLoader()` and `exponentialPaths()`. Each is checked by the walk of `@exponentialcms/query`
before anything is sent, and sent as a GraphQL variable of `children(...)`.

| Option | Type | Default | Description |
|---|---|---|---|
| `client` | `Pick<ExponentialClient, 'request'>` | (required) | Sends the walk's queries. Any object with `request(document, variables)` works (a test double, a client with middleware). |
| `parentId` | `number` | (required) | The node the content is below. A positive integer, else `TypeError`. A parent the user may not read stops the build ("cannot be read"). |
| `selection` | `string` | (required) | The fields of each content, in GraphQL. Class fields go into an inline fragment (`... on ng_article { body { xml } }`). Checked: not empty, no comment, no block string, balanced braces, not an operation (`TypeError`). `urlAlias` is always added; `id`, `remoteId`, `modified` and `location { id }` are always read. |
| `classes` | `string[]` | all classes | Only content of these class identifiers. |
| `depth` | `number` | `1` | How deep below the parent: 1 the children, 2 their children too, ... A positive integer. |
| `language` | `string` | the siteaccess's | Read this translation (`ger-DE`) where the content has it; others come in the siteaccess's language. |
| `pageSize` | `number` | `100` | Content per request (`first`). A positive integer; the server lowers anything above `MaxListLimit` (100). Lower it when the selection is large and the server answers `COMPLEXITY_LIMIT`. |
| `maxPages` | `number` | `10000` | A walk needing more requests than this stops the build. A guard against a list that never ends. |
| `sortField` | `SortField` | `PATH` | `PATH`, `PUBLISHED`, `MODIFIED`, `SECTION`, `DEPTH`, `CLASS_IDENTIFIER`, `CLASS_NAME`, `PRIORITY`, `NAME`, `NODE_ID`. |
| `sortOrder` | `SortOrder` | `ASC` | `ASC` or `DESC`. |
| `signal` | `AbortSignal` | none | Cancels the walk. It reaches every request, so a request in flight stops, and it is checked before each page. An aborted walk throws (the signal's reason, or the client's `ExponentialAbortError` for a request in flight) and the loader or the paths return nothing partial. |

```ts
import { defineExponentialLoader } from '@exponentialcms/vitepress';

// give up on the site after two minutes instead of holding the build
export default defineExponentialLoader({ client, parentId: 89, selection: 'name', signal: AbortSignal.timeout(120_000) });
```

## Loader options (`ExponentialLoaderOptions`)

`defineExponentialLoader(options)` takes the walk options and:

| Option | Type | Default | Description |
|---|---|---|---|
| `transform` | `(nodes) => R \| Promise<R>` | none: the nodes are the data | Turns the walked nodes into the data of the loader. Its result is serialized into the page as JSON, so it must be JSON (no `Date`, `Map`, functions or cycles) and should hold only what pages show. |

The returned object has `watch: []` (the data comes from the site, not from files) and `load()`.

## Paths options (`ExponentialPathsOptions`)

`exponentialPaths(options)` takes the walk options and:

| Option | Type | Default | Description |
|---|---|---|---|
| `param` | `string` | `'slug'` | The route parameter of the file name: `[slug].paths.ts` is `slug`, `[page].paths.ts` is `page`. An identifier (`[A-Za-z_][A-Za-z0-9_]*`), else `TypeError`. |
| `slug` | `(node) => string \| null \| undefined` | the last segment of `safeSlug(urlAlias)`, else the location id | The value of the parameter. Must be one safe segment (`[a-z0-9_-][a-z0-9._-]*`, not `..`). `null`/`undefined` leaves the node out. |
| `richText` | `(node) => RichTextInput` | none: `content` is `''` | The rich text that becomes the page's Markdown, e.g. `(node) => node.body`. |
| `params` | `(node) => Record<string, unknown>` | none | More params (available as `$params` in the page). They may replace `contentId` and `locationId`; the slug param always wins. Values must not contain `__VP_PARAMS_`; nesting deeper than 32 levels is refused. |
| `resolveLink` | `(link: LinkAttributes) => string \| null \| undefined` | none: a link keeps its `href`, a link without one becomes text | Turns the links of the rich text (`nodeId`, `objectId`, `urlId`, `href` ...) into addresses of your site. `undefined` falls back to the link's own `href`; `null` makes the link plain text. Only `http:`, `https:`, `mailto:`, `tel:` and paths are written. |
| `headingOffset` | `number` | `0` | Added to every heading level of the rich text (1 when the page has its own `#` title); levels stay between 1 and 6. |

Each route's params are `{ contentId, locationId, ...params(node), [param]: slug }`.

## `richTextMarkdown(value, options?)`

| Argument | Type | Default | Description |
|---|---|---|---|
| `value` | `RichTextInput` | (required) | The XML string, a `{ xml }` field, a parsed document, or nothing (an empty container). |
| `options` | `RenderOptions` of `@exponentialcms/richtext` | `{}` | `resolveLink`, `headingOffset`, and the other render options of that package. |

## `vitepressSafeMarkdown(markdown)` and `safeSlug(urlAlias)`

No options. See [safe-markdown.md](safe-markdown.md) and [slugs.md](slugs.md).

## Environment variables

The package reads none. These documents and the examples use these names by convention for the client module:

| Name | Holds |
|---|---|
| `EXPONENTIAL_URL` | the site address |
| `EXPONENTIAL_API_KEY` | a personal API key, only when the build must read more than the anonymous user may |
| `EXPONENTIAL_WEBHOOK_SECRET` | the signing secret of the rebuild webhook (in the function that receives it) |
| `BUILD_HOOK_URL` | your host's build hook |

## Server settings that matter

`MaxListLimit` (100) caps `pageSize`; `MaxComplexity` (1000) limits how rich a selection may be at a given page size;
`RateLimitAnonymous` (120 per minute) limits an anonymous build. See
[exponential-background.md](exponential-background.md#limits).
