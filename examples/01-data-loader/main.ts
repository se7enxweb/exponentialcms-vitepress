// A data loader for a *.data.ts file: every article below a node, read at build time, turned into what pages show.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { defineExponentialLoader, type ExponentialDataLoader } from '@exponentialcms/vitepress';
import { contentTree, demoArticles } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const tree = contentTree(demoArticles());
const client = createClient({ url: 'https://www.example.com', siteaccess: 'site', fetch: tree.site.fetch });

// articles.data.ts: `export default defineExponentialLoader(...)`
interface Card {
  name: string;
  link: string;
}
const loader: ExponentialDataLoader<Card[]> = defineExponentialLoader<{ name: string }, Card[]>({
  client,
  parentId: 89,
  classes: ['ng_article'],
  selection: 'name',
  transform: (nodes) => nodes.map((n) => ({ name: n.name, link: `/articles/${n.urlAlias?.split('/').pop() ?? n.id}` })),
});

// VitePress calls load() at build time (and in the dev server); the result is serialized into the page as JSON.
const cards = await loader.load();
show(cards.slice(0, 3));
assert.deepEqual(loader.watch, [], 'the data comes from the site, not from files');
assert.equal(cards.length, 7, 'the folder is not an ng_article');
assert.deepEqual(cards[0], { name: 'Ten minutes of mobility', link: '/articles/ten-minutes-of-mobility' });
assert.doesNotThrow(() => JSON.parse(JSON.stringify(cards)), 'the data must be JSON');

// Without transform the loader returns the walked nodes: the selection plus id, remoteId, modified, location, urlAlias.
const raw = await defineExponentialLoader({ client, parentId: 89, classes: ['ng_article'], selection: 'name' }).load();
assert.deepEqual(Object.keys(raw[0] ?? {}).sort(), ['body', 'id', 'location', 'modified', 'name', 'remoteId', 'urlAlias']);
assert.equal(raw[0]?.location?.id, 868);
