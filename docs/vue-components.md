# Vue components: rich text and images

**What this is.** The Vue components of `@exponentialcms/vitepress/vue`: `ExpRichText` renders a rich text field
(`ezxmltext`) and `ExpImage` an image alias, in a VitePress theme, a Vue page component or any Vue 3 app. **When to
use it.** A theme layout or a component shows Exponential fields that are not part of the page's Markdown, such as
a teaser list with images, or the body of a page loaded by a data loader.

Quick example:

```ts
import { h } from 'vue';
import { ExpImage, ExpRichText } from '@exponentialcms/vitepress/vue';

const body = h(ExpRichText, { xml: '<section><paragraph>Hello</paragraph></section>', headingOffset: 1 });
const image = h(ExpImage, { image: { alt: 'Harbour', variations: [{ alias: 'i480', url: '/h-480.jpg', width: 480, height: 320 }] }, alias: 'i480' });
```

## Markdown routes or components?

| You have | Use |
|---|---|
| one page per content, written by `[slug].paths.ts` | `richText` of `exponentialPaths()`: the body becomes the page's Markdown ([dynamic-routes.md](dynamic-routes.md)) |
| fields in a theme layout, a list, or data from a `*.data.ts` loader | `ExpRichText` and `ExpImage` |

Both are safe for the same reasons: the content is never compiled as a Vue template and never inserted as HTML.

## Ask the query for the fields

`ExpRichText` reads the stored XML of the field, and `links` when you want the server to resolve the links into the
site (Exponential 6.0.15 or later). `ExpImage` reads the variations of the aliases you name:

```ts
import { defineExponentialLoader } from '@exponentialcms/vitepress';

export default defineExponentialLoader({
  client,
  parentId: 89,
  classes: ['ng_article'],
  selection:
    'name ... on ng_article { body { xml links { urlId nodeId objectId href anchor } } image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } } }',
});
```

## `ExpRichText`

```ts
import { defineComponent, h, type PropType } from 'vue';
import type { RichTextLink } from '@exponentialcms/richtext';
import { ExpRichText } from '@exponentialcms/vitepress/vue';

export const Body = defineComponent({
  props: { body: { type: Object as PropType<{ xml: string | null; links?: RichTextLink[] }>, required: true } },
  setup: (props) => () =>
    h(ExpRichText, {
      xml: props.body.xml,
      links: props.body.links,
      headingOffset: 1,
      resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),
      embed: (embed) => h('figure', { 'data-object': embed.objectId }),
    }),
});
```

| Prop | Type | Default | Description |
|---|---|---|---|
| `xml` | `string \| null` | none | The stored XML. `null`, `undefined` and `''` render nothing. |
| `document` | `RichTextDocument` | none | A tree parsed with `parseRichText()`; wins over `xml`. |
| `resolveLink` | `(attributes: LinkAttributes) => string \| null \| undefined` | none | The address of a link into the site. `undefined`: take it from `links`, then the link's own `href`; `null`: plain text. |
| `links` | `readonly RichTextLink[] \| null` | none | The `links` of the field from the GraphQL API. |
| `link` | `(props: { href, target?, title? }, children: VNode[]) => VNodeChild` | an `<a>` | Your own link element. `href` has passed `safeHref`. |
| `embed` | `(attributes: EmbedAttributes, inline: boolean) => VNodeChild` | nothing | An embedded object (an image, a video). |
| `custom` | `(name, attributes, children: VNode[], inline: boolean) => VNodeChild` | `<div data-custom>` / `<span data-custom>` | A custom tag. |
| `headingOffset` | `number` | `0` | Added to every heading level, at most `h6`. |

What it renders: `<p>` (with `class="text-left|right|center|justify"` for an aligned paragraph), `<h1>` to `<h6>`
(with the anchor as `id`), `<strong>`, `<em>`, `<br>`, `<ul>`/`<ol>`, `<table>` with `colspan`/`rowspan`, `<pre>` for
literal text, and anchors as `<a id>`.

`richTextNodes(document, renderers)` returns the same nodes as an array, for a render function of your own.

## `ExpImage`

```ts
import { h } from 'vue';
import type { ImageValueLike } from '@exponentialcms/client';
import { ExpImage } from '@exponentialcms/vitepress/vue';

declare const image: ImageValueLike | null;
const teaser = h(ExpImage, { image, alias: 'i480', srcSetAliases: ['i480', 'i1200'], sizes: '(min-width: 800px) 50vw, 100vw', class: 'teaser' });
```

| Prop | Type | Default | Description |
|---|---|---|---|
| `image` | `ImageValueLike \| null` | `null` | The Image value: `{ alt, variations }`. |
| `alias` | `string` | (required) | The alias for `src`. |
| `srcSetAliases` | `string[]` | none | Aliases for `srcset`, each with its width. |
| `sizes` | `string` | none | Written only with a `srcset`. |
| `alt` | `string` | `''` | The alternative text when the image has none (an empty `alt` counts as none). |
| `loading` | `'lazy' \| 'eager'` | `'lazy'` | `eager` for the first image of a page. |

`class` and other attributes fall through to the `<img>`. `width` and `height` are written only as positive whole
numbers, `decoding="async"` always. Nothing renders when the alias was not asked for or its address is not safe.

## Security

- No `v-html`, no `innerHTML`, no template compilation: `{{ ... }}` and `<script>` in content stay text.
- Link addresses pass `safeHref` of `@exponentialcms/richtext` (`http:`, `https:`, `mailto:`, `tel:`, paths and
  anchors); anything else becomes plain text. `target="_blank"` adds `rel="noopener noreferrer"`.
- Image addresses pass `safeImageUrl` of `@exponentialcms/client` (`http:`, `https:` or a path); `javascript:`,
  `data:` and `//other-host` render nothing. A `srcset` entry with spaces or commas is left out.
- Your `link`, `embed` and `custom` functions return Vue nodes; escape nothing yourself, and do not use `v-html` in them.

## Errors

`XmlParseError` of `@exponentialcms/richtext` is thrown during render when the XML does not parse. Catch it with
`onErrorCaptured` in a parent component, or parse with `parseRichText()` in the loader and pass `document`.
