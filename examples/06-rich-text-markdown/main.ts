// richTextMarkdown(): rich text (ezxmltext) to safe Markdown, from any of the three forms a query can give.
import assert from 'node:assert/strict';
import { parseRichText } from '@exponentialcms/richtext';
import { richTextMarkdown, type RichTextInput } from '@exponentialcms/vitepress';
import { BODY } from '../_mock/tree.js';
import { show } from '../_mock/site.js';

const forms: RichTextInput[] = [
  BODY, // the XML string
  { xml: BODY }, // the RichText field of a query: body { xml }
  parseRichText(BODY), // a document you parsed yourself
];
const outputs = forms.map((value) => richTextMarkdown(value));
show(outputs[0]);
assert.equal(new Set(outputs).size, 1, 'all three forms give the same Markdown');

// links: resolve url_id/node links to addresses of your site; headingOffset shifts header levels
const md = richTextMarkdown(BODY, { resolveLink: (link) => (link.urlId === 7 ? '/fitness/' : undefined), headingOffset: 1 });
assert.match(md, /\[the fitness intro\]\(\/fitness\/\)/);
assert.match(md, /^## Warm up$/m);

// empty values: an empty v-pre container, never an exception
for (const empty of [null, undefined, '', { xml: null }] as RichTextInput[]) {
  assert.equal(richTextMarkdown(empty), '::: v-pre\n\n:::');
}

// HTML in the text is escaped by the renderer; braces by this package
const hostile = richTextMarkdown('<section><paragraph>{{ 1+1 }} &lt;script&gt;alert(1)&lt;/script&gt;</paragraph></section>');
assert.ok(!/(^|[^\\])<script/.test(hostile) && hostile.includes('\\{\\{'));

// malformed XML throws (XmlParseError of @exponentialcms/richtext): the build stops at the page with the bad field
assert.throws(() => richTextMarkdown('<section><paragraph>open'));
