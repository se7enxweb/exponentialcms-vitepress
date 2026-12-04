import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defineExponentialLoader, exponentialPaths, richTextMarkdown, safeSlug, vitepressSafeMarkdown } from '../src/index.js';

const page = (nodes: unknown[], next: string | null) => ({ children: { pageInfo: { hasNextPage: next !== null, endCursor: next }, nodes } });
const node = (id: number, urlAlias: string | null, extra: Record<string, unknown> = {}) => ({ id, remoteId: `r${id}`, modified: 'm', location: { id: id + 10 }, urlAlias, name: `N${id}`, ...extra });

function clientOf(pages: unknown[]) {
  const calls: Record<string, unknown>[] = [];
  return { calls, request: async <T>(document: string, variables?: Record<string, unknown>) => (calls.push({ document, ...variables }), pages.shift() as T) };
}

test('the data loader walks every page and transforms the nodes', async () => {
  const client = clientOf([page([node(1, 'a')], 'c1'), page([node(2, 'b')], null)]);
  const loader = defineExponentialLoader<{ name: string }, string[]>({ client, parentId: 89, selection: 'name', classes: ['ng_article'], depth: 2, language: 'eng-GB', pageSize: 1, maxPages: 4, sortField: 'PUBLISHED', sortOrder: 'DESC', transform: (nodes) => nodes.map((n) => n.name) });
  assert.deepEqual(loader.watch, []);
  assert.deepEqual(await loader.load(), ['N1', 'N2']);
  assert.match(String(client.calls[0]?.['document']), /name urlAlias/);
  assert.deepEqual([client.calls[0]?.['classes'], client.calls[0]?.['depth'], client.calls[0]?.['language'], client.calls[0]?.['sortField'], client.calls[1]?.['after']], [['ng_article'], 2, 'eng-GB', 'PUBLISHED', 'c1']);
  const plain = defineExponentialLoader({ client: clientOf([page([node(3, 'c')], null)]), parentId: 89, selection: 'name' });
  assert.deepEqual((await plain.load()).map((n) => n.id), [3]);
});

test('an incomplete walk makes the loader and the paths throw', async () => {
  const repeated = () => clientOf([page([node(1, 'a')], 'c1'), page([node(2, 'b')], 'c1')]);
  await assert.rejects(defineExponentialLoader({ client: repeated(), parentId: 89, selection: 'name' }).load(), /repeated the cursor/);
  await assert.rejects(exponentialPaths({ client: repeated(), parentId: 89, selection: 'name' }), /repeated the cursor/);
  await assert.rejects(exponentialPaths({ client: clientOf([{ children: null }]), parentId: 89, selection: 'name' }), /cannot be read/);
});

const XML = '<section><paragraph>Hello {{ constructor.constructor("alert(1)")() }} &lt;script&gt;alert(1)&lt;/script&gt;</paragraph><literal>{{ code }} &lt;script&gt;\n:::\n::::::</literal><paragraph>::: danger</paragraph></section>';

test('paths give safe slugs, params and Markdown that Vue cannot compile', async () => {
  const client = clientOf([page([node(1, 'Showcase/Article Test', { body: { xml: XML } }), node(2, '', { body: null })], null)]);
  const routes = await exponentialPaths<{ name: string; body: { xml: string } | null }>({ client, parentId: 89, selection: 'name ... on ng_article { body { xml } }', richText: (n) => n.body, params: (n) => ({ title: n.name, slug: 'ignored' }) });
  assert.deepEqual(routes.map((r) => r.params), [
    { contentId: 1, locationId: 11, title: 'N1', slug: 'article-test' },
    { contentId: 2, locationId: 12, title: 'N2', slug: '12' },
  ]);
  const content = routes[0]?.content ?? '';
  const lines = content.split('\n');
  assert.equal(lines[0], '::::::: v-pre', 'the fence is longer than any colon run of the text');
  assert.equal(lines.at(-1), ':::::::');
  // outside code: braces escaped, < escaped
  assert.match(content, /Hello \\\{\\\{ constructor\.constructor/);
  assert.doesNotMatch(content.replace(/```[\s\S]*?```/g, ''), /(^|[^\\])\{\{|(^|[^\\])<script/);
  // inside code: as written (VitePress renders fences with v-pre and escapes them)
  assert.match(content, /```\n\{\{ code \}\} <script>\n:::\n::::::\n```/);
  assert.equal(routes[1]?.content, '::: v-pre\n\n:::');
});

test('slugs must be one safe segment, unique, and the param a name', async () => {
  const two = () => clientOf([page([node(1, 'x/a'), node(2, 'y/a')], null)]);
  await assert.rejects(exponentialPaths({ client: two(), parentId: 89, selection: 'name' }), /would both be published at a/);
  await assert.rejects(exponentialPaths({ client: two(), parentId: 89, selection: 'name', slug: () => '../x' }), /not one safe path segment/);
  await assert.rejects(exponentialPaths({ client: two(), parentId: 89, selection: 'name', slug: () => 'a/b' }), /not one safe path segment/);
  await assert.rejects(exponentialPaths({ client: two(), parentId: 89, selection: 'name', param: 'bad-name' }), TypeError);
  const routes = await exponentialPaths({ client: two(), parentId: 89, selection: 'name', param: 'page', slug: (n) => (n.id === 1 ? `item-${n.id}` : null) });
  assert.deepEqual(routes.map((r) => r.params['page']), ['item-1']);
  assert.equal(routes[0]?.content, '');
});

test('vitepressSafeMarkdown and richTextMarkdown', () => {
  assert.equal(vitepressSafeMarkdown('Hello {{ name }}'), '::: v-pre\nHello \\{\\{ name \\}\\}\n:::');
  assert.equal(vitepressSafeMarkdown('~~~\n{x}\n~~~\n{y}'), '::: v-pre\n~~~\n{x}\n~~~\n\\{y\\}\n:::');
  assert.match(richTextMarkdown({ xml: '<section><paragraph><link node_id="5">x</link></paragraph></section>' }, { resolveLink: (l) => `/node/${l.nodeId}` }), /\[x\]\(\/node\/5\)/);
  assert.equal(richTextMarkdown(null), '::: v-pre\n\n:::');
  assert.equal(safeSlug('../A b'), 'a-b');
});

test('review: includes, code imports and param markers can never be triggered by content', async () => {
  const ZW = '​';
  const hostile = '<section><literal>&lt;!--@include: ../../../../etc/hostname--&gt;\n&lt;&lt;&lt; @/../secret.ts\n__VP_PARAMS_END__ x</literal><paragraph>&lt;!-- @include: ./a.md --&gt; and &lt;!-- @content --&gt;</paragraph><paragraph>: starts with a colon</paragraph></section>';
  const content = richTextMarkdown({ xml: hostile });
  assert.doesNotMatch(content, /<!--/, 'no <!-- anywhere, code blocks included');
  assert.doesNotMatch(content, /^[ \t]*<<</m, 'no line-leading <<< anywhere');
  assert.doesNotMatch(content, /__VP_PARAMS_/);
  assert.ok(content.includes(`<${ZW}!--@include: ../../../../etc/hostname--`), 'the code keeps its visible text');
  assert.ok(content.includes(`<${ZW}<< @/../secret.ts`));
  assert.match(content, /\n\\: starts with a colon\n/);
  assert.equal(vitepressSafeMarkdown('  <<< @/x\n```\n<<< @/y\n```'), `::: v-pre\n  <${ZW}<< @/x\n\`\`\`\n<${ZW}<< @/y\n\`\`\`\n:::`);
  const client = () => clientOf([page([node(1, 'a', { name: 'x __VP_PARAMS_END__ y' })], null)]);
  await assert.rejects(exponentialPaths<{ name: string }>({ client: client(), parentId: 1, selection: 'name', params: (n) => ({ title: n.name }) }), /__VP_PARAMS_; refused/);
  await assert.rejects(exponentialPaths({ client: client(), parentId: 1, selection: 'name', params: () => ({ deep: [{ ['__VP_PARAMS_START']: 1 }] }) }), /refused/);
});

test('a signal reaches every request of the walk, and an aborted walk returns nothing', async () => {
  // the signal is passed to each request
  const seen: (AbortSignal | undefined)[] = [];
  const pages = [page([node(1, 'a')], 'c1'), page([node(2, 'b')], null)];
  const recording = { request: async <T>(_d: string, _v?: Record<string, unknown>, o?: { signal?: AbortSignal }) => (seen.push(o?.signal), pages.shift() as T) };
  const controller = new AbortController();
  const nodes = await defineExponentialLoader({ client: recording, parentId: 89, selection: 'name', signal: controller.signal }).load();
  assert.equal(nodes.length, 2);
  assert.deepEqual(seen, [controller.signal, controller.signal]);

  // aborted after the first page: no second request, the loader and the paths reject, nothing partial
  for (const run of ['loader', 'paths'] as const) {
    const abortAfterFirst = new AbortController();
    let requests = 0;
    const client = {
      request: async <T>() => {
        requests++;
        abortAfterFirst.abort(new Error('stopped'));
        return page([node(1, 'a')], 'c1') as T;
      },
    };
    const options = { client, parentId: 89, selection: 'name', signal: abortAfterFirst.signal };
    await assert.rejects(run === 'loader' ? defineExponentialLoader(options).load() : exponentialPaths(options), /stopped/);
    assert.equal(requests, 1, `${run}: no request after the abort`);
  }

  // an already aborted signal sends no request at all
  let none = 0;
  const idle = { request: async <T>() => (none++, page([], null) as T) };
  await assert.rejects(exponentialPaths({ client: idle, parentId: 89, selection: 'name', signal: AbortSignal.abort(new Error('early')) }), /early/);
  assert.equal(none, 0);
});

test('rich text links with parentheses come out as one Markdown destination', () => {
  const markdown = richTextMarkdown('<section><paragraph><link href="/wiki/Foo_(bar)">Foo</link></paragraph></section>');
  assert.match(markdown, /\[Foo\]\(\/wiki\/Foo_%28bar%29\)/);
});
