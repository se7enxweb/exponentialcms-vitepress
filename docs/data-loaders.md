# Data loaders (deep dive)

**What this is.** Everything about `defineExponentialLoader()`: what VitePress does with it, the walk, `transform`,
the data that reaches the browser, the dev server, and the limits. **When to use it.** Lists, menus, indexes,
feeds: anything a page shows that comes from many content objects.

Quick example:

```ts
// menu.data.ts
import { defineExponentialLoader } from '@exponentialcms/vitepress';
import { client } from './.vitepress/exponential';

export default defineExponentialLoader<{ name: string }, { text: string; link: string }[]>({
  client,
  parentId: 2,
  classes: ['folder'],
  selection: 'name',
  sortField: 'PRIORITY',
  transform: (nodes) => nodes.map((n) => ({ text: n.name, link: `/${n.urlAlias ?? ''}` })),
});
```

## How VitePress uses it

1. A file named `*.data.ts` (or `.js`, `.mts`) exports a default object with `load()` (and `watch`).
2. A page or component imports `data` from it: `import { data } from './menu.data'`.
3. At build time VitePress calls `load()` once and puts its result into the page bundle as JSON.
4. In the dev server, `load()` runs when the data is first needed; `watch` lists files whose change runs it again.

`defineExponentialLoader()` returns `{ watch: [], load }`. `watch` is empty because the data comes from the site, not
from files: in the dev server, restart (or touch the data file) to read again.

## What `load()` does

1. Runs the cursor walk of `@exponentialcms/query` below `parentId`, with your options, page after page, until the
   server says there is no next page.
2. Throws when the walk cannot reach the end (see [errors-and-retries.md](errors-and-retries.md)): the build fails.
3. Calls `transform(nodes)` when given (it may be async), and returns its result; else returns the nodes.

Each node holds your selection, `id`, `remoteId`, `modified`, `location { id }` and `urlAlias`
(`ExponentialNode<T>`).

## `transform`

Keep what pages show, in the shape they need:

```ts
import { defineExponentialLoader } from '@exponentialcms/vitepress';

interface Post {
  title: string;
  date: string;
  link: string;
}

export default defineExponentialLoader<{ name: string; published: string | null }, Post[]>({
  client,
  parentId: 89,
  classes: ['ng_article'],
  depth: 3,
  selection: 'name published',
  sortField: 'PUBLISHED',
  sortOrder: 'DESC',
  transform: (nodes) =>
    nodes.map((n) => ({
      title: n.name,
      date: n.published ? n.published.slice(0, 10) : '',
      link: `/articles/${n.urlAlias?.split('/').pop() ?? n.id}`,
    })),
});
```

Rules:

- **JSON only.** The result is serialized into the page. A `Date` becomes a string, a `Map` an empty object, functions
  disappear.
- **Small.** Every byte is shipped to every visitor of every page that imports the data. Leave out rich text, ids
  you do not use, and anything internal.
- **Nothing secret.** Never a key, a token, an e-mail address the page does not show.
- **Make links with the same rule as the paths file**, so every link has a page (see [slugs.md](slugs.md)).

## Several loaders

One loader per list. Each runs its own walk, so two loaders over the same folder read it twice; share a module that
caches the promise for the build if the folder is large:

```ts
// .vitepress/articles.ts
import { defineExponentialLoader, type ExponentialNode } from '@exponentialcms/vitepress';
import { client } from './exponential';

type Article = ExponentialNode<{ name: string }>;
let pending: Promise<Article[]> | undefined;
export function allArticles(): Promise<Article[]> {
  pending ??= defineExponentialLoader<{ name: string }>({ client, parentId: 89, classes: ['ng_article'], depth: 3, selection: 'name' }).load();
  return pending;
}
```

In the dev server that promise lives until the server restarts.

## Limits

| Limit | Why | What to do |
|---|---|---|
| no cancelling | the walk takes no signal | a hung request ends at the client's `timeoutMs` |
| a large subtree reads everything | a loader returns one array | narrow with `classes` and `depth`; one loader per section |
| `pageSize` 100 with a rich selection can pass `MaxComplexity` | the server multiplies page size and fields | lower `pageSize` |
| no partial results | an incomplete walk throws | fix the cause; see [troubleshooting.md](troubleshooting.md) |
