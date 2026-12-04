// The walk options: classes, depth, language, page size, a page limit and the sort order, as the server receives them.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { defineExponentialLoader, type ExponentialWalkOptions } from '@exponentialcms/vitepress';
import { contentTree, demoArticles } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const tree = contentTree(demoArticles());
const client = createClient({ url: 'https://www.example.com', siteaccess: 'site', fetch: tree.site.fetch });

const walk: ExponentialWalkOptions = {
  client,
  parentId: 89,
  selection: 'name',
  classes: ['ng_article'],
  depth: 2, // the children and their children
  language: 'ger-DE', // the German translation where there is one
  pageSize: 4, // four per request: 9 articles take 3 requests
  maxPages: 10, // more pages than this stops the build
  sortField: 'PUBLISHED',
  sortOrder: 'DESC',
};
const nodes = await defineExponentialLoader<{ name: string }>(walk).load();
show(nodes.map((n) => n.name));

assert.equal(nodes.length, 9);
assert.equal(tree.variables.length, 3, 'one request per page');
assert.deepEqual(tree.variables[0], { parentId: 89, depth: 2, first: 4, sortField: 'PUBLISHED', sortOrder: 'DESC', classes: ['ng_article'], language: 'ger-DE' });
assert.equal(typeof tree.variables[1]?.['after'], 'string', 'the second request continues after the first page');
assert.equal(nodes[0]?.name, 'Stretching 2025', 'DESC reverses the order; a node without a German translation keeps its name');
assert.ok(nodes.some((n) => n.name === 'Overnight oats (DE)'));

// The selection is checked before anything is sent: a comment, an operation or unbalanced braces throw.
await assert.rejects(defineExponentialLoader({ client, parentId: 89, selection: 'name }' }).load(), TypeError);
await assert.rejects(defineExponentialLoader({ client, parentId: 89, selection: 'name # x' }).load(), TypeError);
// ... and so do a bad parent, page size or page limit.
await assert.rejects(defineExponentialLoader({ client, parentId: 0, selection: 'name' }).load(), TypeError);
await assert.rejects(defineExponentialLoader({ client, parentId: 89, selection: 'name', pageSize: 0 }).load(), TypeError);
await assert.rejects(defineExponentialLoader({ client, parentId: 89, selection: 'name', maxPages: 1.5 }).load(), TypeError);

// A signal cancels the walk: an aborted signal sends no request and the loader returns nothing.
const before = tree.variables.length;
await assert.rejects(
  defineExponentialLoader({ client, parentId: 89, selection: 'name', signal: AbortSignal.abort(new Error('cancelled')) }).load(),
  /cancelled/,
);
assert.equal(tree.variables.length, before, 'no request after an abort');
