import { test } from 'node:test';
import assert from 'node:assert/strict';
import { h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { parseRichText } from '@exponentialcms/richtext';
import { ExpImage, ExpRichText, richTextNodes } from '../src/vue.js';

const strip = (html: string): string => html.replace(/<!--\[-->|<!--]-->|<!---->/g, '');

test('ExpRichText renders elements, never markup from the content, and keeps Vue syntax as text', async () => {
  const xml =
    '<section><header>Title</header><paragraph align="center">Hello {{ constructor.constructor("alert(1)")() }} &lt;script&gt;alert(1)&lt;/script&gt; <strong>bold</strong></paragraph><paragraph><line>a</line><line><emphasize>it</emphasize></line></paragraph>' +
    '<ul><li><paragraph>one</paragraph></li></ul><table><tr><th>h</th><td colspan="2">c</td></tr></table><literal>&lt;b&gt;code&lt;/b&gt;</literal></section>';
  const html = strip(await renderToString(h(ExpRichText, { xml, headingOffset: 1 })));
  assert.match(html, /^<h2>Title<\/h2><p class="text-center">Hello \{\{ constructor\.constructor\(&quot;alert\(1\)&quot;\)\(\) \}\} &lt;script&gt;alert\(1\)&lt;\/script&gt; <strong>bold<\/strong><\/p><p>a<br><em>it<\/em><\/p>/);
  assert.match(html, /<ul><li><p>one<\/p><\/li><\/ul><table><tbody><tr><th><p>h<\/p><\/th><td colspan="2"><p>c<\/p><\/td><\/tr><\/tbody><\/table><pre>&lt;b&gt;code&lt;\/b&gt;<\/pre>$/);
  assert.doesNotMatch(html, /<script/);
});

test('a paragraph without alignment has no class attribute', async () => {
  assert.equal(strip(await renderToString(h(ExpRichText, { xml: '<section><paragraph>plain</paragraph><paragraph align="evil">x</paragraph></section>' }))), '<p>plain</p><p>x</p>');
});

test('ExpRichText drops unsafe link addresses, resolves site links and adds rel to new windows', async () => {
  const xml =
    '<section><paragraph><link href="javascript:alert(1)">bad</link> <link href="https://exponential.earth/" target="_blank" title="T">ext</link> ' +
    '<link node_id="60">node</link> <link object_id="57">listed</link> <link node_id="61">hidden</link></paragraph></section>';
  const html = strip(
    await renderToString(
      h(ExpRichText, {
        xml,
        resolveLink: (l) => (l.nodeId === 60 ? '/about' : l.nodeId === 61 ? null : undefined),
        links: [{ objectId: 57, href: '/listed' }],
      }),
    ),
  );
  assert.equal(html, '<p>bad <a href="https://exponential.earth/" target="_blank" title="T" rel="noopener noreferrer">ext</a> <a href="/about">node</a> <a href="/listed">listed</a> hidden</p>');
});

test('ExpRichText: embeds, custom tags and links through your functions; empty input renders nothing', async () => {
  const xml = '<section><paragraph><link href="/x">go</link><custom name="hl">mark</custom></paragraph><embed object_id="5"/><custom name="box"><paragraph>in</paragraph></custom></section>';
  const html = strip(
    await renderToString(
      h(ExpRichText, {
        xml,
        link: (props, children) => h('a', { href: props.href, 'data-router': '' }, children),
        embed: (e, inline) => h('figure', { 'data-object': e.objectId, 'data-inline': String(inline) }),
      }),
    ),
  );
  assert.equal(html, '<p><a href="/x" data-router>go</a><span data-custom="hl">mark</span></p><figure data-object="5" data-inline="false"></figure><div data-custom="box"><p>in</p></div>');
  const custom = strip(await renderToString(h(ExpRichText, { xml: '<section><custom name="box"><paragraph>in</paragraph></custom></section>', custom: (name, _a, children) => h('aside', { 'data-tag': name }, children) })));
  assert.equal(custom, '<aside data-tag="box"><p>in</p></aside>');
  assert.equal(strip(await renderToString(h(ExpRichText, { xml: null }))), '');
  assert.equal(strip(await renderToString(h(ExpRichText, { document: parseRichText('<section><paragraph>doc</paragraph></section>'), xml: '<section><paragraph>xml</paragraph></section>' }))), '<p>doc</p>');
  assert.equal(strip(await renderToString(h('div', null, richTextNodes(parseRichText('<section><paragraph>n</paragraph></section>'))))), '<div><p>n</p></div>');
});

const image = {
  alt: 'Harbour "quoted"',
  variations: [
    { alias: 'i480', url: '/h-480.jpg', width: 480, height: 320 },
    { alias: 'i1200', url: '/h-1200.jpg', width: 1200, height: 800 },
    { alias: 'bad', url: 'javascript:alert(1)', width: 10, height: 10 },
    { alias: 'odd', url: '/odd.jpg', width: -5, height: 1.5 },
  ],
};

test('ExpImage renders an image alias with size, srcset, sizes and lazy loading, attributes escaped', async () => {
  const html = await renderToString(h(ExpImage, { image, alias: 'i1200', srcSetAliases: ['i480', 'i1200', 'bad'], sizes: '100vw" onerror="x', class: 'hero' }));
  assert.equal(
    html,
    '<img src="/h-1200.jpg" alt="Harbour &quot;quoted&quot;" width="1200" height="800" srcset="/h-480.jpg 480w, /h-1200.jpg 1200w" sizes="100vw&quot; onerror=&quot;x" loading="lazy" decoding="async" class="hero">',
  );
  assert.equal(await renderToString(h(ExpImage, { image: { variations: image.variations }, alias: 'odd', alt: 'fallback', loading: 'eager' })), '<img src="/odd.jpg" alt="fallback" loading="eager" decoding="async">');
});

test('ExpImage renders nothing for an unsafe address, a missing alias or no image', async () => {
  for (const props of [{ image, alias: 'bad' }, { image, alias: 'missing' }, { image: null, alias: 'i480' }]) {
    assert.equal(strip(await renderToString(h(ExpImage, props))), '');
  }
});
