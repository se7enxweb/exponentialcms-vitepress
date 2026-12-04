// Why a build stops: every way the walk refuses to give a partial list, and the error each one throws.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { defineExponentialLoader, exponentialPaths } from '@exponentialcms/vitepress';
import { contentTree, demoArticles } from '../_mock/tree.js';
import { mockSite, show } from '../_mock/site.js';

const url = 'https://www.example.com';
const walk = { parentId: 89, selection: 'name', classes: ['ng_article'] };

// 1. the parent cannot be read (a wrong id, or the anonymous user may not read it)
const unreadable = createClient({ url, fetch: contentTree(demoArticles(), { unreadable: true }).site.fetch });
await assert.rejects(defineExponentialLoader({ client: unreadable, ...walk }).load(), /node 89 cannot be read/);

// 2. the server repeats a cursor (the list changed during the walk, or a broken proxy cache)
const repeating = createClient({ url, fetch: contentTree(demoArticles(), { repeatCursor: true }).site.fetch });
await assert.rejects(exponentialPaths({ client: repeating, ...walk, pageSize: 2 }), /repeated the cursor/);

// 3. more pages than maxPages
const many = createClient({ url, fetch: contentTree(demoArticles()).site.fetch });
await assert.rejects(defineExponentialLoader({ client: many, ...walk, pageSize: 2, maxPages: 2 }).load(), /more than 2 pages below node 89/);

// 4. a GraphQL error (here: a field the class does not have) is the client's ExponentialGraphQLError
const strict = createClient({
  url,
  retry: false,
  fetch: mockSite({ operations: { ExponentialWalkChildren: () => ({ errors: [{ message: 'Cannot query field "nope" on type "ng_article".', extensions: { code: 'VALIDATION' } }] }) } }).fetch,
});
const error = await defineExponentialLoader({ client: strict, ...walk, selection: '... on ng_article { nope }' }).load().catch((e: unknown) => e);
show(error instanceof Error ? error.message : error);
assert.ok(error instanceof Error && error.name === 'ExponentialGraphQLError');
