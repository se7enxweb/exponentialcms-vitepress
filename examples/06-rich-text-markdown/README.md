# 06: Rich text as Markdown

**Shows:** `richTextMarkdown()`, `RichTextInput` (an XML string, a `{ xml }` field, a parsed document, or empty), the
`resolveLink` and `headingOffset` render options, and what happens to hostile and malformed input.

```bash
npm run build && npm run examples -- 06
```

`richTextMarkdown(value, options)` is `vitepressSafeMarkdown(toMarkdown(parse(value), options))`. The render options
are those of `@exponentialcms/richtext`. See [docs/safe-markdown.md](../../docs/safe-markdown.md).
