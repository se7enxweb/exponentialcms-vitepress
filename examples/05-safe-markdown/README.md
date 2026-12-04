# 05: Safe Markdown for VitePress

**Shows:** `vitepressSafeMarkdown()` and each protection it applies.

```bash
npm run build && npm run examples -- 05
```

VitePress compiles every Markdown page into a Vue component, and reads the raw text for include and import
directives before it parses Markdown. Text that came from the CMS must never reach either.

| Input | What VitePress would do | What the function does |
|---|---|---|
| `{{ expr }}` in text | evaluate it as a Vue expression | escape the braces, and wrap everything in `::: v-pre` |
| a line of colons | close a custom container early | escape a leading colon outside code; inside code, make the fence longer than any run |
| `<!-- @include: path -->` | paste a file of the build machine | break `<!--` with a zero-width space, everywhere |
| `<<< path` at a line start | import a file as a code block | break it with a zero-width space, everywhere |
| `__VP_PARAMS_` | end the params block of a dynamic page | break the marker |

See [docs/safe-markdown.md](../../docs/safe-markdown.md).
