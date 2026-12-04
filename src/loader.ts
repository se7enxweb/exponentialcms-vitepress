/**
 * Data loaders and dynamic route paths for VitePress, on the cursor walk of @exponentialcms/query: a walk that cannot
 * reach the end throws, so the build fails instead of publishing a site with pages missing.
 *
 *   // articles.data.ts
 *   export default defineExponentialLoader({ client, parentId: 89, selection: 'name urlAlias' });
 *
 *   // articles/[slug].paths.ts
 *   export default { paths: () => exponentialPaths({ client, parentId: 89, selection: 'name ... on ng_article { body { xml } }',
 *                                                     richText: (node) => node.body }) };
 */

import type { ExponentialClient } from '@exponentialcms/client';
import { collectChildren, type SortField, type SortOrder, type WalkedNode, type WalkOptions } from '@exponentialcms/query';
import type { RenderOptions } from '@exponentialcms/richtext';
import { richTextMarkdown, type RichTextInput } from './markdown.js';
import { safeSlug } from './slug.js';

/**
 * The options of the cursor walk that both `defineExponentialLoader()` and `exponentialPaths()` run: every content
 * below `parentId`, page by page with `first`/`after`, until the server says there is no next page. Every value goes to
 * the server as a GraphQL variable; `urlAlias` is always added to the selection.
 *
 * @example
 * ```ts
 * import type { ExponentialWalkOptions } from '@exponentialcms/vitepress';
 *
 * const walk: ExponentialWalkOptions = {
 *   client,
 *   parentId: 89,
 *   selection: 'name modified',
 *   classes: ['ng_article'],
 *   depth: 3,
 *   language: 'eng-GB',
 *   pageSize: 50,
 *   maxPages: 200,
 *   sortField: 'PUBLISHED',
 *   sortOrder: 'DESC',
 *   signal: AbortSignal.timeout(120_000),
 * };
 * ```
 */
export interface ExponentialWalkOptions {
  client: Pick<ExponentialClient, 'request'>;
  /** The node the content is below. */
  parentId: number;
  /** The fields of each content; id, remoteId, modified, location { id } and urlAlias are always read. */
  selection: string;
  classes?: string[];
  depth?: number;
  language?: string;
  pageSize?: number;
  maxPages?: number;
  sortField?: SortField;
  sortOrder?: SortOrder;
  /**
   * Cancels the walk: it reaches every request (so a request in flight stops) and is checked before each page. An
   * aborted walk throws (the signal's reason, or the client's ExponentialAbortError for a request in flight) and
   * returns nothing partial.
   */
  signal?: AbortSignal;
}

/**
 * A node of the walk: the fields of your selection (`T`), the four the walk always reads (`id`, `remoteId`,
 * `modified`, `location { id }`) and `urlAlias`.
 *
 * @example
 * ```ts
 * import type { ExponentialNode } from '@exponentialcms/vitepress';
 *
 * type Article = ExponentialNode<{ name: string }>;
 * const link = (node: Article): string => `/articles/${node.urlAlias?.split('/').pop() ?? node.id}`;
 * ```
 */
export type ExponentialNode<T = Record<string, unknown>> = WalkedNode<T & { urlAlias?: string | null }>;

async function walk<T>(options: ExponentialWalkOptions): Promise<ExponentialNode<T>[]> {
  const walkOptions: WalkOptions = { parentId: options.parentId, selection: `${options.selection} urlAlias` };
  if (options.classes) walkOptions.classes = options.classes;
  if (options.depth !== undefined) walkOptions.depth = options.depth;
  if (options.language !== undefined) walkOptions.language = options.language;
  if (options.pageSize !== undefined) walkOptions.pageSize = options.pageSize;
  if (options.maxPages !== undefined) walkOptions.maxPages = options.maxPages;
  if (options.sortField !== undefined) walkOptions.sortField = options.sortField;
  if (options.sortOrder !== undefined) walkOptions.sortOrder = options.sortOrder;
  const signal = options.signal;
  if (!signal) return collectChildren<T & { urlAlias?: string | null }>(options.client, walkOptions);
  walkOptions.signal = signal;
  // every request of the walk gets the signal, so a request in flight stops too
  const client = options.client;
  const withSignal: Pick<ExponentialClient, 'request'> = {
    request: (document, variables, requestOptions) => client.request(document, variables, { ...requestOptions, signal }),
  };
  const nodes = await collectChildren<T & { urlAlias?: string | null }>(withSignal, walkOptions);
  signal.throwIfAborted();
  return nodes;
}

/**
 * The options of {@link defineExponentialLoader}: the walk options and an optional `transform`.
 *
 * @example
 * ```ts
 * import type { ExponentialLoaderOptions } from '@exponentialcms/vitepress';
 *
 * const options: ExponentialLoaderOptions<{ name: string }, string[]> = {
 *   client,
 *   parentId: 89,
 *   selection: 'name',
 *   transform: (nodes) => nodes.map((n) => n.name),
 * };
 * ```
 */
export interface ExponentialLoaderOptions<T, R> extends ExponentialWalkOptions {
  /** Turns the nodes into the data of the loader (default: the nodes). The result must be JSON. */
  transform?: (nodes: ExponentialNode<T>[]) => R | Promise<R>;
}

/**
 * What a `*.data.ts` file exports: `watch` (always empty: the data comes from the site, not from files) and
 * `load()`, which VitePress calls at build time and on each load in the dev server.
 *
 * @example
 * ```ts
 * import { defineExponentialLoader, type ExponentialDataLoader } from '@exponentialcms/vitepress';
 *
 * const loader: ExponentialDataLoader<string[]> = defineExponentialLoader<{ name: string }, string[]>({
 *   client,
 *   parentId: 89,
 *   selection: 'name',
 *   transform: (nodes) => nodes.map((n) => n.name),
 * });
 * const names = await loader.load();
 * ```
 */
export interface ExponentialDataLoader<R> {
  watch: string[];
  load(): Promise<R>;
}

/**
 * A VitePress data loader: export it as the default of a `*.data.ts` file. It reads every content below the node
 * (the whole cursor walk) each time `load()` runs, and throws when the walk does not reach the end, so the build fails
 * instead of publishing a list with entries missing. Whatever `transform` returns (the nodes without it) is
 * serialized into the page as JSON: return only what pages show.
 *
 * @param options - The walk options and `transform`; see {@link ExponentialLoaderOptions}.
 * @returns `{ watch: [], load() }`.
 *
 * @example
 * ```ts
 * // articles.data.ts
 * import { defineExponentialLoader } from '@exponentialcms/vitepress';
 *
 * export default defineExponentialLoader<{ name: string }, { name: string; link: string }[]>({
 *   client,
 *   parentId: 89,
 *   classes: ['ng_article'],
 *   selection: 'name',
 *   transform: (nodes) => nodes.map((n) => ({ name: n.name, link: `/articles/${n.urlAlias?.split('/').pop() ?? n.id}` })),
 * });
 * ```
 */
export function defineExponentialLoader<T = Record<string, unknown>, R = ExponentialNode<T>[]>(options: ExponentialLoaderOptions<T, R>): ExponentialDataLoader<R> {
  return {
    watch: [],
    async load() {
      const nodes = await walk<T>(options);
      options.signal?.throwIfAborted();
      return options.transform ? await options.transform(nodes) : (nodes as unknown as R);
    },
  };
}

/**
 * One route of a `[param].paths.ts` file: `params` (available as `$params` in the page) and `content` (the Markdown
 * VitePress puts at `<!-- @content -->`).
 *
 * @example
 * ```ts
 * import type { ExponentialRoute } from '@exponentialcms/vitepress';
 *
 * const route: ExponentialRoute = { params: { slug: 'about', contentId: 58, locationId: 60 }, content: '::: v-pre\nAbout us\n:::' };
 * ```
 */
export interface ExponentialRoute {
  params: Record<string, unknown>;
  content: string;
}

/**
 * The options of {@link exponentialPaths}: the walk options and how each node becomes a route.
 *
 * @example
 * ```ts
 * import { safeSlug, type ExponentialPathsOptions } from '@exponentialcms/vitepress';
 *
 * type Article = { name: string; body: { xml: string } | null };
 * const options: ExponentialPathsOptions<Article> = {
 *   client,
 *   parentId: 89,
 *   depth: 3,
 *   selection: 'name ... on ng_article { body { xml } }',
 *   param: 'slug',
 *   slug: (node) => safeSlug(node.urlAlias)?.replaceAll('/', '-'),
 *   richText: (node) => node.body,
 *   params: (node) => ({ title: node.name }),
 *   resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),
 *   headingOffset: 1,
 * };
 * ```
 */
export interface ExponentialPathsOptions<T> extends ExponentialWalkOptions {
  /** The route parameter of the file name ([slug].paths.ts: slug, the default). */
  param?: string;
  /**
   * The slug of a node; must be one safe segment (a-z, 0-9, ".", "_", "-"). Default: the last segment of the URL
   * alias, or the location id when there is none.
   */
  slug?: (node: ExponentialNode<T>) => string | null | undefined;
  /** The rich text that becomes the page's Markdown (e.g. node => node.body). Without it the content is empty. */
  richText?: (node: ExponentialNode<T>) => RichTextInput;
  /** More route parameters (available as $params in the page). */
  params?: (node: ExponentialNode<T>) => Record<string, unknown>;
  /** Links and embeds of the rich text (see RenderOptions of @exponentialcms/richtext). */
  resolveLink?: RenderOptions['resolveLink'];
  headingOffset?: number;
}

const SEGMENT = /^[a-z0-9_-][a-z0-9._-]*$/;

/**
 * VitePress carries the params of a dynamic route inside the page source between __VP_PARAMS_START and
 * __VP_PARAMS_END__; a value holding a marker could end that block early and turn the rest into page source.
 */
function assertNoParamsMarker(value: unknown, where: string, depth = 0): void {
  if (depth > 32) throw new Error(`exponential: ${where} are nested too deeply`);
  if (typeof value === 'string') {
    if (value.includes('__VP_PARAMS_')) throw new Error(`exponential: ${where} hold the VitePress marker __VP_PARAMS_; refused`);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) assertNoParamsMarker(item, where, depth + 1);
    return;
  }
  if (typeof value === 'object' && value !== null) {
    for (const [key, item] of Object.entries(value)) {
      assertNoParamsMarker(key, where, depth + 1);
      assertNoParamsMarker(item, where, depth + 1);
    }
  }
}
const PARAM = /^[A-Za-z_][A-Za-z0-9_]*$/;

function defaultSlug(node: ExponentialNode<unknown>): string {
  const slug = safeSlug(node.urlAlias);
  return slug === null ? String(node.location?.id ?? node.id) : (slug.split('/').pop() ?? String(node.id));
}

/**
 * The routes of a `[slug].paths.ts` file: one per content of the walk, with a safe slug, the params
 * `contentId`, `locationId` and your own, and the rich text as Markdown that VitePress cannot compile as a Vue template.
 * It throws when the walk does not reach the end, when a slug is not one safe segment (`a-z 0-9 . _ -`, never `..`),
 * when two nodes get the same slug, when params hold VitePress's `__VP_PARAMS_` marker, and (as `TypeError`) when
 * `param` is not an identifier.
 *
 * @param options - See {@link ExponentialPathsOptions}.
 * @returns The routes, in the order of the walk.
 *
 * @example
 * ```ts
 * // articles/[slug].paths.ts
 * import { exponentialPaths } from '@exponentialcms/vitepress';
 *
 * export default {
 *   paths: () =>
 *     exponentialPaths<{ name: string; body: { xml: string } | null }>({
 *       client,
 *       parentId: 89,
 *       classes: ['ng_article'],
 *       selection: 'name ... on ng_article { body { xml } }',
 *       richText: (node) => node.body,
 *       params: (node) => ({ title: node.name }),
 *     }),
 * };
 * ```
 */
export async function exponentialPaths<T = Record<string, unknown>>(options: ExponentialPathsOptions<T>): Promise<ExponentialRoute[]> {
  const param = options.param ?? 'slug';
  if (!PARAM.test(param)) throw new TypeError(`${param} is not a route parameter name`);
  const render: RenderOptions = {};
  if (options.resolveLink) render.resolveLink = options.resolveLink;
  if (options.headingOffset !== undefined) render.headingOffset = options.headingOffset;
  const nodes = await walk<T>(options);
  options.signal?.throwIfAborted();
  const seen = new Map<string, number>();
  const routes: ExponentialRoute[] = [];
  for (const node of nodes) {
    const slug = options.slug ? options.slug(node) : defaultSlug(node as ExponentialNode<unknown>);
    if (slug === null || slug === undefined) continue;
    if (!SEGMENT.test(slug) || slug === '..') throw new Error(`exponential: "${slug}" is not one safe path segment (content ${node.id})`);
    const other = seen.get(slug);
    if (other !== undefined) throw new Error(`exponential: content ${other} and ${node.id} would both be published at ${slug}`);
    seen.set(slug, node.id);
    const params = { contentId: node.id, locationId: node.location?.id ?? null, ...(options.params?.(node) ?? {}), [param]: slug };
    assertNoParamsMarker(params, `the params of content ${node.id}`);
    routes.push({
      params,
      content: options.richText ? richTextMarkdown(options.richText(node), render) : '',
    });
  }
  return routes;
}
