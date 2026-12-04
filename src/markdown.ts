/**
 * Markdown that VitePress can compile safely. VitePress turns Markdown into a Vue template, so text such as {{ x }}
 * would run as an expression, and a line of colons could close a container early. Before parsing, it also reads the
 * raw text for `<!-- @include: path -->` (which pastes a file of the server's disk into the page) and `<<< path`
 * (which imports a file as code), anywhere, code blocks included. vitepressSafeMarkdown() therefore escapes braces
 * and leading colons outside code blocks, breaks every `<!--` and every line-leading `<<<` with a zero-width space
 * (code blocks included, where it is invisible), and wraps everything in a ::: v-pre container whose fence is longer
 * than any run of colons in the text, so Vue never compiles the content.
 */

import { parseRichText, toMarkdown, type RenderOptions, type RichTextDocument } from '@exponentialcms/richtext';

/**
 * A rich text value as a query can give it: the XML string, a `RichText` field (`{ xml }`), a document parsed with
 * `@exponentialcms/richtext`, or nothing (`null`, `undefined`, `''`, `{ xml: null }`: an empty document).
 *
 * @example
 * ```ts
 * import { richTextMarkdown, type RichTextInput } from '@exponentialcms/vitepress';
 *
 * const value: RichTextInput = { xml: '<section><paragraph>Hello</paragraph></section>' };
 * richTextMarkdown(value); // '::: v-pre\nHello\n:::'
 * ```
 */
export type RichTextInput = string | { xml?: string | null } | RichTextDocument | null | undefined;

export function documentOf(value: RichTextInput): RichTextDocument {
  if (value && typeof value === 'object' && 'type' in value && value.type === 'document') return value;
  if (value && typeof value === 'object' && 'xml' in value) return parseRichText(value.xml ?? '');
  return parseRichText(typeof value === 'string' ? value : '');
}

/** Escapes { and } and a leading : outside fenced code blocks (CommonMark renders \{ as { and \: as :). */
function escapeBraces(markdown: string): string {
  let fence: string | null = null;
  return markdown
    .split('\n')
    .map((line) => {
      const opener = /^\s*(`{3,}|~{3,})/.exec(line);
      if (fence === null && opener?.[1]) {
        fence = opener[1];
        return line;
      }
      if (fence !== null) {
        // a closing fence: only the fence character, at least as many as the opener
        const trimmed = line.trim();
        if (trimmed.length >= fence.length && [...trimmed].every((char) => char === fence?.[0])) fence = null;
        return line;
      }
      return line.replace(/[{}]/g, (brace) => `\\${brace}`).replace(/^(\s*):/, '$1\\:');
    })
    .join('\n');
}

/**
 * Markdown made safe for VitePress, which compiles Markdown into a Vue template and reads the raw text for include
 * and import directives: braces and line-leading colons are escaped outside code blocks; every `<!--`, every
 * line-leading `<<<` and every `__VP_PARAMS_` is broken with a zero-width space, code included; and the whole text is
 * wrapped in a `v-pre` container whose fence is longer than any run of colons at a line start.
 *
 * @param markdown - Markdown from any source.
 *
 * @example
 * ```ts
 * import { vitepressSafeMarkdown } from '@exponentialcms/vitepress';
 *
 * vitepressSafeMarkdown('Hello {{ name }}'); // '::: v-pre\nHello \\{\\{ name \\}\\}\n:::'
 * ```
 */
export function vitepressSafeMarkdown(markdown: string): string {
  const escaped = breakRawDirectives(escapeBraces(markdown));
  let longest = 2;
  for (const match of escaped.matchAll(/^\s*(:+)/gm)) longest = Math.max(longest, match[1]?.length ?? 0);
  const fence = ':'.repeat(longest + 1);
  return `${fence} v-pre\n${escaped}\n${fence}`;
}

const ZERO_WIDTH = '​';

/**
 * Breaks what VitePress reads from the raw text before Markdown is parsed: `<!--` (includes, the @content
 * placeholder), a line-leading `<<<` (code imports) and the markers of dynamic route params. Everywhere, code
 * included: a zero-width space after the first character keeps the visible text the same.
 */
function breakRawDirectives(text: string): string {
  return text
    .replace(/<!--/g, `<${ZERO_WIDTH}!--`)
    .replace(/^([ \t]*)<<</gm, `$1<${ZERO_WIDTH}<<`)
    .replace(/__VP_PARAMS_/g, `_${ZERO_WIDTH}_VP_PARAMS_`);
}

/**
 * The Markdown of a rich text (`ezxmltext`), safe for VitePress: `toMarkdown()` of `@exponentialcms/richtext`, then
 * {@link vitepressSafeMarkdown}. Empty input gives an empty container; malformed XML throws the renderer's
 * `XmlParseError`.
 *
 * @param value - See {@link RichTextInput}.
 * @param options - The render options of `@exponentialcms/richtext` (`resolveLink`, `headingOffset` ...).
 *
 * @example
 * ```ts
 * import { richTextMarkdown } from '@exponentialcms/vitepress';
 *
 * const markdown = richTextMarkdown('<section><paragraph>See <link node_id="60">about us</link>.</paragraph></section>', {
 *   resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),
 * });
 * ```
 */
export function richTextMarkdown(value: RichTextInput, options: RenderOptions = {}): string {
  return vitepressSafeMarkdown(toMarkdown(documentOf(value), options));
}
