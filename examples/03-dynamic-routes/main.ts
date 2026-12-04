// The routes of a [slug].paths.ts file: one route per article, with params and the rich text as safe Markdown.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { exponentialPaths, type ExponentialRoute } from '@exponentialcms/vitepress';
import { contentTree, demoArticles } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const tree = contentTree(demoArticles());
const client = createClient({ url: 'https://www.example.com', siteaccess: 'site', fetch: tree.site.fetch });

// articles/[slug].paths.ts: `export default { paths: () => exponentialPaths(...) }`
const routes: ExponentialRoute[] = await exponentialPaths<{ name: string; body: { xml: string } | null }>({
  client,
  parentId: 89,
  classes: ['ng_article'],
  selection: 'name ... on ng_article { body { xml } }',
  richText: (node) => node.body,
  params: (node) => ({ title: node.name }),
  resolveLink: (link) => (link.href ? link.href : undefined),
  headingOffset: 1, // the page has its own <h1>: section headers start at ##
});
show(routes[0]?.params, routes[0]?.content);

assert.equal(routes.length, 7);
// params: contentId and locationId, yours, and the slug (the last segment of the URL alias)
assert.deepEqual(routes[0]?.params, { contentId: 312, locationId: 868, title: 'Ten minutes of mobility', slug: 'ten-minutes-of-mobility' });
// content: Markdown inside a v-pre container, placed by VitePress at <!-- @content --> of articles/[slug].md
const content = routes[0]?.content ?? '';
assert.ok(content.startsWith('::: v-pre\n') && content.endsWith('\n:::'));
assert.match(content, /\*\*healthy\*\*/);
assert.match(content, /\[the fitness intro\]\(\/fitness\)/);
assert.match(content, /^## Warm up$/m, 'headingOffset 1 turns the first header level into ##');

// Without richText a route has empty content (a page made only of params).
const bare = await exponentialPaths({ client, parentId: 89, classes: ['ng_article'], selection: 'name' });
assert.equal(bare[0]?.content, '');
