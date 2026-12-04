// A miniature VitePress build: run the loader and the paths, render each route into its page template, write files.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@exponentialcms/client';
import { defineExponentialLoader, exponentialPaths, type ExponentialNode } from '@exponentialcms/vitepress';
import { contentTree, demoArticles } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const tree = contentTree(demoArticles());
const client = createClient({ url: 'https://www.example.com', siteaccess: 'site', fetch: tree.site.fetch });
const out = join('build-examples', 'out', 'articles');
mkdirSync(out, { recursive: true });

type Article = { name: string; body: { xml: string } | null };
const selection = 'name ... on ng_article { body { xml } }';

// articles.data.ts -> the index page's data
const index = await defineExponentialLoader<Article, { title: string; href: string }[]>({
  client,
  parentId: 89,
  classes: ['ng_article'],
  selection,
  transform: (nodes: ExponentialNode<Article>[]) => nodes.map((n) => ({ title: n.name, href: `/articles/${n.urlAlias?.split('/').pop() ?? n.id}` })),
}).load();

// articles/[slug].paths.ts -> one page per article
const routes = await exponentialPaths<Article>({ client, parentId: 89, classes: ['ng_article'], selection, richText: (n) => n.body, params: (n) => ({ title: n.name }) });

// what VitePress does with articles/[slug].md: $params replaced, <!-- @content --> replaced by the route's content
const template = '# {{ $params.title }}\n\n<!-- @content -->\n';
for (const route of routes) {
  const page = template.replace('{{ $params.title }}', String(route.params['title'])).replace('<!-- @content -->', route.content);
  writeFileSync(join(out, `${String(route.params['slug'])}.md`), page);
}
writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 2));

const written = readFileSync(join(out, 'ten-minutes-of-mobility.md'), 'utf8');
show(written);
assert.match(written, /^# Ten minutes of mobility\n\n::: v-pre\n/);
assert.equal(index.length, routes.length, 'every index entry has a page');
assert.ok(index.every((entry) => routes.some((r) => `/articles/${String(r.params['slug'])}` === entry.href)));
