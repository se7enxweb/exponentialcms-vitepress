// vitepressSafeMarkdown(): Markdown that VitePress can compile without running anything from it.
import assert from 'node:assert/strict';
import { vitepressSafeMarkdown } from '@exponentialcms/vitepress';
import { show } from '../_mock/site.js';

// 1. Vue interpolation in text: braces escaped (\{ renders as {), and the whole text in a v-pre container.
const text = vitepressSafeMarkdown('Hello {{ user.name }}');
show(text);
assert.equal(text, '::: v-pre\nHello \\{\\{ user.name \\}\\}\n:::');

// 2. A line of colons cannot close the container. Outside code a leading colon is escaped (\: renders as :); inside a
//    code block it stays, so the fence is made one colon longer than the longest run at the start of any line.
const text2 = vitepressSafeMarkdown('::: danger\nnot a container\n::::::');
assert.equal(text2, '::: v-pre\n\\::: danger\nnot a container\n\\::::::\n:::');
const inCode = vitepressSafeMarkdown('```\n::::::\n```');
assert.equal(inCode.split('\n')[0], '::::::: v-pre');
assert.equal(inCode.split('\n').at(-1), ':::::::');

// 3. Code blocks keep their braces (VitePress renders fences with v-pre itself).
const code = vitepressSafeMarkdown('```ts\nconst o = { a: 1 };\n```');
assert.match(code, /const o = \{ a: 1 \};/);

// 4. Raw-text directives are broken everywhere, code included, with an invisible zero-width space:
//    <!-- @include: path --> would paste a file of the build machine into the page, <<< path would import one as code.
const ZWSP = '​';
const include = vitepressSafeMarkdown('<!-- @include: ../../.env -->\n```\n<<< /etc/passwd\n```');
assert.ok(!include.includes('<!--'), 'no comment opener is left');
assert.ok(include.includes(`<${ZWSP}!--`));
assert.ok(include.includes(`<${ZWSP}<< /etc/passwd`));
// 5. The marker of VitePress's params block is broken too.
assert.ok(!vitepressSafeMarkdown('__VP_PARAMS_END__').includes('__VP_PARAMS_'));
