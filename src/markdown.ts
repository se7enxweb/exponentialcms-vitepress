/**
 * Markdown that VitePress can compile safely. VitePress turns Markdown into a Vue template, so text such as {{ x }}
 * would run as an expression, and a line of colons could close a container early. vitepressSafeMarkdown() escapes
 * braces outside code blocks and wraps everything in a ::: v-pre container whose fence is longer than any run of
 * colons in the text, so Vue never compiles the content.
 */

import { parseRichText, toMarkdown, type RenderOptions, type RichTextDocument } from '@exponentialcms/richtext';

/** A rich text value: the XML, a RichText field ({ xml }), or a parsed document. */
export type RichTextInput = string | { xml?: string | null } | RichTextDocument | null | undefined;

export function documentOf(value: RichTextInput): RichTextDocument {
  if (value && typeof value === 'object' && 'type' in value && value.type === 'document') return value;
  if (value && typeof value === 'object' && 'xml' in value) return parseRichText(value.xml ?? '');
  return parseRichText(typeof value === 'string' ? value : '');
}

/** Escapes { and } outside fenced code blocks (CommonMark renders \{ as {). */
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
      return line.replace(/[{}]/g, (brace) => `\\${brace}`);
    })
    .join('\n');
}

/**
 * Markdown made safe for VitePress: braces escaped outside code, and the whole text inside a v-pre container.
 *
 *   vitepressSafeMarkdown('Hello {{ name }}'); // '::: v-pre\nHello \\{\\{ name \\}\\}\n:::'
 */
export function vitepressSafeMarkdown(markdown: string): string {
  let longest = 2;
  for (const match of markdown.matchAll(/^\s*(:+)/gm)) longest = Math.max(longest, match[1]?.length ?? 0);
  const fence = ':'.repeat(longest + 1);
  return `${fence} v-pre\n${escapeBraces(markdown)}\n${fence}`;
}

/**
 * The Markdown of a rich text, safe for VitePress.
 *
 *   richTextMarkdown(article.body, { resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : null) });
 */
export function richTextMarkdown(value: RichTextInput, options: RenderOptions = {}): string {
  return vitepressSafeMarkdown(toMarkdown(documentOf(value), options));
}
