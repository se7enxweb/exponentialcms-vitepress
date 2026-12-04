# Testing with the mock

**What this is.** How to test loader and paths files without a site and without VitePress: a client double, the mock
content tree of the examples, simulating every failure, and a contract test against a real test site. **When to use
it.** Unit tests of your `*.data.ts` and `*.paths.ts` files, and CI.

Quick example, a test double in four lines:

```ts
import { exponentialPaths } from '@exponentialcms/vitepress';

const page = { children: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [{ id: 312, remoteId: 'r', modified: null, location: { id: 868 }, urlAlias: 'fitness/mobility', name: 'Mobility' }] } };
const fake = { request: async <T,>(): Promise<T> => page as T };
const routes = await exponentialPaths({ client: fake, parentId: 89, selection: 'name' });
// routes[0].params: { contentId: 312, locationId: 868, slug: 'mobility' }
```

## Why it is easy

Both functions take `client: Pick<ExponentialClient, 'request'>`: any object with `request(document, variables)`.
They never import VitePress. So a test calls `load()` or `paths()` directly, the way VitePress does at build time.

## The mock content tree

[`examples/_mock/tree.ts`](../examples/_mock/tree.ts) answers the walk the way Exponential does: cursors with `first`
and `after`, `classes`, `depth`, `language`, `sortOrder`, and it records the variables of every request. It sits on
the mock site of [`examples/_mock/site.ts`](../examples/_mock/site.ts), so the real `@exponentialcms/client` runs in
between, with its retries and errors.

```ts
import { createClient } from '@exponentialcms/client';
import { defineExponentialLoader } from '@exponentialcms/vitepress';
import { contentTree, demoArticles } from '../../examples/_mock/tree.js'; // from a test in test/unit/

const tree = contentTree(demoArticles());
const testClient = createClient({ url: 'https://test.invalid', fetch: tree.site.fetch });
const names = await defineExponentialLoader<{ name: string }, string[]>({
  client: testClient,
  parentId: 89,
  classes: ['ng_article'],
  selection: 'name',
  pageSize: 3,
  transform: (nodes) => nodes.map((n) => n.name),
}).load();
// names.length === 7, tree.variables.length === 3
```

Copy the two files into your tests; they are part of the examples, not of the package.

## Simulating failures

| To test | Do |
|---|---|
| an unreadable parent | `contentTree(nodes, { unreadable: true })` |
| a repeated cursor | `contentTree(nodes, { repeatCursor: true })` with a small `pageSize` |
| too many pages | a small `maxPages` with a small `pageSize` |
| a GraphQL error | `mockSite({ operations: { ExponentialWalkChildren: () => ({ errors: [{ message: 'x', extensions: { code: 'VALIDATION' } }] }) } })` |
| a slug collision | two nodes whose aliases end in the same segment |
| malformed rich text | a node with `body: '<section><paragraph>open'` |

Make the client fail fast in tests: `retry: false`.

## Checking what VitePress will build

Example [09](../examples/09-build-simulation/) fills a page template with the routes and writes the files, which is
what VitePress does. Assert on the files: a heading, the `::: v-pre` container, that every list entry has a page.

## A contract test against a test site

The mock does not know your classes. Once per CI run (never against production), walk a real test site and assert
that the selection validates and the slugs are unique:

```ts
import { createClient } from '@exponentialcms/client';
import { exponentialPaths } from '@exponentialcms/vitepress';

const site = process.env['EXPONENTIAL_TEST_URL'];
if (site) {
  const real = createClient({ url: site, siteaccess: 'site' });
  const routes = await exponentialPaths({ client: real, parentId: 89, classes: ['ng_article'], selection: 'name ... on ng_article { body { xml } }' });
  if (routes.length === 0) throw new Error('the test site has no articles below node 89');
}
```

This package's own CI runs `npm test` (unit tests with a client double) and `npm run examples` (the mock tree) on
Node 20, 22 and 24, and a daily live job against an Exponential 6 site.
