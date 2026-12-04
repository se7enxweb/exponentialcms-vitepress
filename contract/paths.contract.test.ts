/** The loader and the paths against a real Exponential: EXPONENTIAL_CONTRACT_URL (a demo or test site, read only). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { defineExponentialLoader, exponentialPaths } from '../src/index.js';

const url = process.env['EXPONENTIAL_CONTRACT_URL'];

test('the loader and the paths read the children of the root of the siteaccess', { skip: url ? false : 'EXPONENTIAL_CONTRACT_URL is not set' }, async () => {
  const client = createClient({ url: url ?? '' });
  const root = await client.request<{ siteaccess: { rootNodeId: number } }>('{ siteaccess { rootNodeId } }');
  const parentId = root.siteaccess.rootNodeId;
  const names = await defineExponentialLoader<{ name: string }, string[]>({ client, parentId, selection: 'name', pageSize: 5, transform: (nodes) => nodes.map((n) => n.name) }).load();
  assert.ok(names.length > 0, 'the root has children');
  const routes = await exponentialPaths<{ name: string }>({ client, parentId, selection: 'name', pageSize: 5, params: (n) => ({ title: n.name }) });
  assert.equal(routes.length, names.length);
  for (const route of routes) {
    assert.match(String(route.params['slug']), /^[a-z0-9_-][a-z0-9._-]*$/);
    assert.equal(typeof route.params['title'], 'string');
  }
});
