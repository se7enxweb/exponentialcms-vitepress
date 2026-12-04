# 09: A miniature build

**Shows:** the loader and the paths together, `ExponentialNode`, and what VitePress does with the routes: the page
template's `$params` and `<!-- @content -->` filled, one file per route, the index data as JSON.

```bash
npm run build && npm run examples -- 09
```

The files land in `build-examples/out/articles/`. A real build does the same through VitePress; this example only
shows the data flow, so you can check what your pages will contain without installing VitePress. See
[docs/rendering-ssr-ssg-edge.md](../../docs/rendering-ssr-ssg-edge.md).
