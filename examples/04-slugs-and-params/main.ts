// Slug rules: the default, your own slug function, leaving nodes out, the param name, collisions and refusals.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { exponentialPaths, safeSlug } from '@exponentialcms/vitepress';
import { contentTree, demoArticles } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const tree = contentTree(demoArticles());
const client = createClient({ url: 'https://www.example.com', siteaccess: 'site', fetch: tree.site.fetch });
const walk = { client, parentId: 89, classes: ['ng_article'], selection: 'name' };

// With depth 2, two articles end in the same alias segment: fitness/2026/stretching and fitness/2025/stretching.
await assert.rejects(exponentialPaths({ ...walk, depth: 2 }), /content 401 and 402 would both be published at stretching/);

// A slug function that keeps more of the alias, joined with "-", gives each one its own page.
const routes = await exponentialPaths({ ...walk, depth: 2, slug: (node) => safeSlug(node.urlAlias)?.replaceAll('/', '-') });
show(routes.map((r) => r.params['slug']));
assert.ok(routes.some((r) => r.params['slug'] === 'fitness-2026-stretching'));

// null or undefined leaves a node out; the param of a [page].paths.ts file is named "page".
const some = await exponentialPaths({ ...walk, param: 'page', slug: (node) => (node.id % 2 === 0 ? `article-${node.id}` : null) });
assert.deepEqual(some.map((r) => r.params['page']), ['article-312', 'article-314', 'article-316', 'article-318']);

// The slug param always wins over your params; contentId and locationId can be replaced by yours.
const own = await exponentialPaths({ ...walk, params: (node) => ({ slug: 'ignored', contentId: `c${node.id}` }) });
assert.equal(own[0]?.params['slug'], 'ten-minutes-of-mobility');
assert.equal(own[0]?.params['contentId'], 'c312');

// Refused: a slug that is not one safe segment, and a param name that is not an identifier.
await assert.rejects(exponentialPaths({ ...walk, slug: () => 'a/b' }), /not one safe path segment/);
await assert.rejects(exponentialPaths({ ...walk, slug: () => '..' }), /not one safe path segment/);
await assert.rejects(exponentialPaths({ ...walk, slug: () => 'Upper' }), /not one safe path segment/);
await assert.rejects(exponentialPaths({ ...walk, param: 'my-slug' }), TypeError);
// Params that hold VitePress's internal marker are refused: they could end the params block of the page early.
await assert.rejects(exponentialPaths({ ...walk, params: () => ({ x: '__VP_PARAMS_END__' }) }), /__VP_PARAMS_/);
