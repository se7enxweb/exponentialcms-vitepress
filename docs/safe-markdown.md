# Safe Markdown for VitePress (deep dive)

**What this is.** Why content from a CMS cannot be pasted into a VitePress page as it is, and exactly what
`vitepressSafeMarkdown()` and `richTextMarkdown()` do about it. **When to use it.** Before you put any text that you
did not write yourself into a VitePress page, and when reviewing this package's security.

Quick example:

```ts
import { vitepressSafeMarkdown } from '@exponentialcms/vitepress';

vitepressSafeMarkdown('Price: {{ 2 * 21 }} <!-- @include: ../.env -->');
// '::: v-pre\nPrice: \\{\\{ 2 * 21 \\}\\} <​!-- @include: ../.env -->\n:::'
```

## The problem

VitePress does three things with a Markdown page that make foreign text dangerous:

1. **It compiles the page into a Vue component.** `{{ expression }}` in text is evaluated, and HTML is handed to
   Vue's template compiler. An editor's `{{ constructor.constructor('...')() }}` would run in the build and in
   visitors' browsers.
2. **It reads the raw text for directives before parsing Markdown**, code blocks included: `<!-- @include: path -->`
   pastes a file of the build machine into the page, and `<<< path` at a line start imports a file as a code block.
   An editor could publish `.env` or a private key.
3. **It carries dynamic route params inside the page source** between markers (`__VP_PARAMS_START` ...
   `__VP_PARAMS_END__`). Text holding a marker could end that block early.

Custom containers (`::: tip`, `::: danger`) add a fourth: a line of colons in text could close the container the text
sits in.

## What `vitepressSafeMarkdown()` does

In this order:

| Step | Where | Effect |
|---|---|---|
| escape `{` and `}` | outside fenced code blocks | `\{` renders as `{`, and Vue sees no interpolation |
| escape a leading `:` | outside fenced code blocks | `\:::` renders as `:::` and opens or closes nothing |
| break `<!--` | everywhere, code included | `<` + zero-width space + `!--`: no include, no `@content` placeholder |
| break a line-leading `<<<` | everywhere, code included | `<` + zero-width space + `<<`: no code import |
| break `__VP_PARAMS_` | everywhere | `_` + zero-width space + `_VP_PARAMS_` |
| wrap in `::: v-pre` | the whole text | Vue does not compile anything inside; the fence is one colon longer than the longest run of colons left at a line start (only code blocks can still have them), so nothing inside can close it |

Fenced code blocks (```` ``` ```` and `~~~`, three or more) keep their braces and colons: VitePress renders fences
with `v-pre` itself, and Markdown does not interpret their text.

## What `richTextMarkdown()` adds

It first renders the rich text with `toMarkdown()` of `@exponentialcms/richtext`, which escapes `<`, `>`, `*`, `_`, `[`
and the other Markdown characters in text. So no HTML element, and no `<script>` or `<style>` block, can come from
content; then it applies `vitepressSafeMarkdown()`.

## What it does not do

- **Indented code blocks** (four spaces) are treated as text: braces in them are escaped and show a backslash.
  `toMarkdown()` writes fences, never indented code, so rich text is not affected; Markdown of your own may be.
- **The zero-width space stays in code.** It is invisible, but a reader who copies a code line holding `<!--` copies
  it too.
- **Your own template is not touched.** Only text passed to these functions is made safe; what you write in
  `[slug].md` is compiled by Vue as usual.
- **It is not an HTML sanitizer.** Markdown you pass in that holds raw HTML stays raw HTML inside `v-pre` (not
  compiled by Vue, but rendered by the browser). Pass text through `@exponentialcms/richtext` or escape it yourself.

## Using it on other text

Any text from outside (a field of type `eztext`, an import, a user comment) that you put into a page through
`content` or a Markdown file should go through `vitepressSafeMarkdown()`:

```ts
import { vitepressSafeMarkdown } from '@exponentialcms/vitepress';

const summary = 'Use {{ and }} freely: they are escaped.';
const content = vitepressSafeMarkdown(summary.replace(/[<>*_[\]`]/g, (c) => `\\${c}`));
```

Text you show through Vue (`{{ $params.title }}`, `v-text`) needs nothing: Vue escapes interpolated values.
