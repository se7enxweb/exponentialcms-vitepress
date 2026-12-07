/**
 * Vue components for VitePress themes and pages: `ExpRichText` renders a rich text (`ezxmltext`) as Vue elements, and
 * `ExpImage` renders an image alias as an `<img>` with its size, a `srcset` and lazy loading. Neither inserts an HTML
 * string (no `v-html`, no `innerHTML`), so editors' markup cannot inject script, and no text is compiled as a Vue
 * template, so `{{ ... }}` in content stays text.
 *
 *   import { ExpImage, ExpRichText } from '@exponentialcms/vitepress/vue';
 *   h(ExpRichText, { xml: page.body.xml, headingOffset: 1 })
 */

import { defineComponent, Fragment, h, type PropType, type VNode, type VNodeChild } from 'vue';
import { imageAttributes, type ImageValueLike } from '@exponentialcms/client';
import {
  hrefFromLinks,
  parseRichText,
  safeHref,
  type Block,
  type EmbedAttributes,
  type Inline,
  type LinkAttributes,
  type RichTextDocument,
  type RichTextLink,
} from '@exponentialcms/richtext';

/**
 * How `ExpRichText` renders what belongs to your site: link addresses, your own link element, embedded objects,
 * custom tags, and the heading offset. Every function returns Vue nodes (`h(...)`), never HTML strings.
 *
 * @example
 * ```ts
 * import { h } from 'vue';
 * import type { RichTextRenderers } from '@exponentialcms/vitepress/vue';
 *
 * const renderers: RichTextRenderers = {
 *   resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined),
 *   embed: (e) => h('figure', { 'data-object': e.objectId }),
 *   custom: (name, _attributes, children, inline) => h(inline ? 'mark' : 'aside', { 'data-tag': name }, children),
 *   headingOffset: 1,
 * };
 * ```
 */
export interface RichTextRenderers {
  /** The address of a link into the site (url_id, node_id, object_id); undefined: `links`, then its href; null: no link. */
  resolveLink?: ((attributes: LinkAttributes) => string | null | undefined) | undefined;
  /**
   * The links of the field as the GraphQL API answers them (`body { xml links { urlId nodeId objectId href anchor } }`,
   * Exponential 6.0.15 or later): a link `resolveLink` does not resolve takes its address from here.
   */
  links?: readonly RichTextLink[] | null | undefined;
  /** Your own link element (a router link); default: `<a>`. The `href` has passed `safeHref`. */
  link?: ((props: { href: string; target?: string; title?: string }, children: VNode[]) => VNodeChild) | undefined;
  /** An embedded object (an image, a video); default: nothing. */
  embed?: ((attributes: EmbedAttributes, inline: boolean) => VNodeChild) | undefined;
  /** A custom tag; default: `<div data-custom>` or `<span data-custom>` with its content. */
  custom?: ((name: string, attributes: Record<string, string>, children: VNode[], inline: boolean) => VNodeChild) | undefined;
  /** Added to every heading level (the page has its own h1); at most h6. */
  headingOffset?: number | undefined;
}

const text = (value: string): VNode => h(Fragment, null, [value]);
const wrap = (child: VNodeChild): VNode => h(Fragment, null, [child]);

function inline(nodes: Inline[], r: RichTextRenderers): VNode[] {
  return nodes.map((node): VNode => {
    switch (node.type) {
      case 'text':
        return text(node.value);
      case 'strong':
        return h('strong', null, inline(node.children, r));
      case 'emphasis':
        return h('em', null, inline(node.children, r));
      case 'break':
        return h('br');
      case 'anchor':
        return node.name ? h('a', { id: node.name }) : wrap(null);
      case 'link': {
        const children = inline(node.children, r);
        let resolved = r.resolveLink ? r.resolveLink(node.attributes) : undefined;
        if (resolved === undefined) resolved = hrefFromLinks(node.attributes, r.links);
        const raw = resolved === undefined ? (node.attributes.href ?? null) : resolved;
        const href = safeHref(raw && node.attributes.anchor && !raw.includes('#') ? `${raw}#${node.attributes.anchor}` : raw);
        if (href === null) return h(Fragment, null, children);
        const props: { href: string; target?: string; title?: string } = { href };
        if (node.attributes.target === '_blank') props.target = '_blank';
        if (node.attributes.title) props.title = node.attributes.title;
        if (r.link) return wrap(r.link(props, children));
        return h('a', { ...props, rel: props.target ? 'noopener noreferrer' : undefined }, children);
      }
      case 'embed':
        return wrap(r.embed?.(node.attributes, true) ?? null);
      case 'custom': {
        const children = inline(node.children, r);
        return wrap(r.custom ? r.custom(node.name, node.attributes, children, true) : h('span', { 'data-custom': node.name }, children));
      }
    }
  });
}

function blocks(nodes: Block[], r: RichTextRenderers): VNode[] {
  return nodes.map((node): VNode => {
    switch (node.type) {
      case 'paragraph':
        // an aligned paragraph gets its class; any other gets no class attribute at all (Vue would write class="")
        return h('p', node.align && /^(left|right|center|justify)$/.test(node.align) ? { class: `text-${node.align}` } : null, inline(node.children, r));
      case 'heading': {
        const level = Math.min(6, Math.max(1, node.level + (r.headingOffset ?? 0)));
        return h(`h${level}`, { id: node.anchor }, inline(node.children, r));
      }
      case 'list':
        return h(node.ordered ? 'ol' : 'ul', null, node.items.map((item) => h('li', null, blocks(item, r))));
      case 'table':
        return h('table', null, [
          node.caption ? h('caption', null, [node.caption]) : wrap(null),
          h('tbody', null, node.rows.map((row) =>
            h('tr', null, row.map((cell) => h(cell.header ? 'th' : 'td', { colspan: cell.colspan, rowspan: cell.rowspan }, blocks(cell.children, r)))))),
        ]);
      case 'literal':
        return h('pre', null, [node.value]);
      case 'embed':
        return wrap(r.embed?.(node.attributes, false) ?? null);
      case 'custom': {
        const children = blocks(node.children, r);
        return wrap(r.custom ? r.custom(node.name, node.attributes, children, false) : h('div', { 'data-custom': node.name }, children));
      }
    }
  });
}

/**
 * The Vue nodes of a rich text: what `ExpRichText` renders, for your own render functions.
 *
 * @param document - A document parsed with `parseRichText()` of `@exponentialcms/richtext`.
 * @param renderers - See {@link RichTextRenderers}.
 *
 * @example
 * ```ts
 * import { h } from 'vue';
 * import { parseRichText } from '@exponentialcms/richtext';
 * import { richTextNodes } from '@exponentialcms/vitepress/vue';
 *
 * const body = h('article', null, richTextNodes(parseRichText('<section><paragraph>Hello</paragraph></section>')));
 * ```
 */
export function richTextNodes(document: RichTextDocument, renderers: RichTextRenderers = {}): VNode[] {
  return blocks(document.children, renderers);
}

/**
 * Renders a rich text (`ezxmltext`) as Vue elements, never as an HTML string: editors' markup cannot inject script,
 * link addresses pass `safeHref` (`javascript:` and the like become plain text), `target="_blank"` links get
 * `rel="noopener noreferrer"`, and embeds and custom tags render through your functions. Props: `xml` (the field's
 * stored XML) or `document` (a parsed tree, which wins), and every option of {@link RichTextRenderers}. Malformed XML
 * throws `XmlParseError` of `@exponentialcms/richtext` during render.
 *
 * @example
 * ```ts
 * import { defineComponent, h, type PropType } from 'vue';
 * import type { RichTextLink } from '@exponentialcms/richtext';
 * import { ExpRichText } from '@exponentialcms/vitepress/vue';
 *
 * export const ArticleBody = defineComponent({
 *   props: { xml: String, links: Array as PropType<RichTextLink[]> },
 *   setup: (props) => () =>
 *     h(ExpRichText, { xml: props.xml, links: props.links, headingOffset: 1, resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined) }),
 * });
 * ```
 */
export const ExpRichText = defineComponent({
  name: 'ExpRichText',
  props: {
    /** The stored XML (the field `xml` of RichText); `null`, `undefined` or `''` render nothing. */
    xml: { type: String as PropType<string | null | undefined>, default: undefined },
    /** A parsed tree; wins over `xml`. */
    document: { type: Object as PropType<RichTextDocument | undefined>, default: undefined },
    resolveLink: { type: Function as PropType<RichTextRenderers['resolveLink']>, default: undefined },
    links: { type: Array as PropType<readonly RichTextLink[] | null | undefined>, default: undefined },
    link: { type: Function as PropType<RichTextRenderers['link']>, default: undefined },
    embed: { type: Function as PropType<RichTextRenderers['embed']>, default: undefined },
    custom: { type: Function as PropType<RichTextRenderers['custom']>, default: undefined },
    headingOffset: { type: Number, default: 0 },
  },
  setup(props) {
    return () => h(Fragment, null, richTextNodes(props.document ?? parseRichText(props.xml), props));
  },
});

/**
 * Renders one image alias as an `<img>` with its `width` and `height`, a `srcset` of other aliases by width (with
 * `sizes`), `loading="lazy"` (unless `eager`) and `decoding="async"`. Nothing renders when the alias was not asked for
 * or its address is not safe (`javascript:`, `data:`, another host by `//`). Built on `imageAttributes()` of
 * `@exponentialcms/client`. Ask the query for the aliases: `image { alt variations(aliases: ["i480", "i1200"]) {
 * alias url width height } }`. Props: `image`, `alias`, `srcSetAliases`, `sizes`, `alt` (used when the image has
 * none, default `''`), `loading`, `class`.
 *
 * @example
 * ```ts
 * import { h } from 'vue';
 * import type { ImageValueLike } from '@exponentialcms/client';
 * import { ExpImage } from '@exponentialcms/vitepress/vue';
 *
 * declare const image: ImageValueLike | null;
 * const hero = h(ExpImage, { image, alias: 'i1200', srcSetAliases: ['i480', 'i1200'], sizes: '100vw', loading: 'eager', class: 'hero' });
 * ```
 */
export const ExpImage = defineComponent({
  name: 'ExpImage',
  props: {
    image: { type: Object as PropType<ImageValueLike | null | undefined>, default: null },
    /** The alias for `src` (one of the variations asked for). */
    alias: { type: String, required: true },
    /** Aliases for srcset, by width (the variations asked for). */
    srcSetAliases: { type: Array as PropType<string[] | undefined>, default: undefined },
    sizes: { type: String as PropType<string | undefined>, default: undefined },
    /** Alternative text when the image has none (default ''). */
    alt: { type: String as PropType<string | undefined>, default: undefined },
    loading: { type: String as PropType<'lazy' | 'eager'>, default: 'lazy' },
  },
  setup(props) {
    return () => {
      const options: { srcSetAliases?: string[]; sizes?: string; alt?: string } = {};
      if (props.srcSetAliases) options.srcSetAliases = props.srcSetAliases;
      if (props.sizes) options.sizes = props.sizes;
      if (props.alt !== undefined) options.alt = props.alt;
      const img = imageAttributes(props.image, props.alias, options);
      if (!img) return null;
      return h('img', {
        src: img.src,
        alt: img.alt,
        width: img.width,
        height: img.height,
        srcset: img.srcset,
        sizes: img.sizes,
        loading: props.loading === 'eager' ? 'eager' : 'lazy',
        decoding: 'async',
      });
    };
  },
});
