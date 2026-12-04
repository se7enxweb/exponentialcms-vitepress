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
}

/** A node of the walk with its urlAlias. */
export type ExponentialNode<T = Record<string, unknown>> = WalkedNode<T & { urlAlias?: string | null }>;

function walk<T>(options: ExponentialWalkOptions): Promise<ExponentialNode<T>[]> {
  const walkOptions: WalkOptions = { parentId: options.parentId, selection: `${options.selection} urlAlias` };
  if (options.classes) walkOptions.classes = options.classes;
  if (options.depth !== undefined) walkOptions.depth = options.depth;
  if (options.language !== undefined) walkOptions.language = options.language;
  if (options.pageSize !== undefined) walkOptions.pageSize = options.pageSize;
  if (options.maxPages !== undefined) walkOptions.maxPages = options.maxPages;
  if (options.sortField !== undefined) walkOptions.sortField = options.sortField;
  if (options.sortOrder !== undefined) walkOptions.sortOrder = options.sortOrder;
  return collectChildren<T & { urlAlias?: string | null }>(options.client, walkOptions);
}

export interface ExponentialLoaderOptions<T, R> extends ExponentialWalkOptions {
  /** Turns the nodes into the data of the loader (default: the nodes). The result must be JSON. */
  transform?: (nodes: ExponentialNode<T>[]) => R | Promise<R>;
}

/** The object a *.data.ts file exports. */
export interface ExponentialDataLoader<R> {
  watch: string[];
  load(): Promise<R>;
}

/**
 * A VitePress data loader (export it as the default of a *.data.ts file). It reads every content below the node at
 * build time, and in dev on each load; it throws when the walk does not reach the end.
 *
 *   export default defineExponentialLoader({ client, parentId: 89, selection: 'name urlAlias',
 *     transform: (nodes) => nodes.map((n) => ({ name: n.name, link: `/${n.urlAlias}` })) });
 */
export function defineExponentialLoader<T = Record<string, unknown>, R = ExponentialNode<T>[]>(options: ExponentialLoaderOptions<T, R>): ExponentialDataLoader<R> {
  return {
    watch: [],
    async load() {
      const nodes = await walk<T>(options);
      return options.transform ? await options.transform(nodes) : (nodes as unknown as R);
    },
  };
}

/** One route of a [param].paths.ts file. */
export interface ExponentialRoute {
  params: Record<string, unknown>;
  content: string;
}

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
 * The routes of a [slug].paths.ts file: a safe slug per content, its fields as params, and the rich text as Markdown
 * that VitePress cannot compile as a Vue template (v-pre, escaped braces). Throws when the walk does not reach the end,
 * when a slug is not one safe segment, and when two nodes get the same slug.
 *
 *   export default { paths: () => exponentialPaths({ client, parentId: 89, selection: 'name ... on ng_article { body { xml } }',
 *                                                     richText: (n) => n.body, params: (n) => ({ title: n.name }) }) };
 */
export async function exponentialPaths<T = Record<string, unknown>>(options: ExponentialPathsOptions<T>): Promise<ExponentialRoute[]> {
  const param = options.param ?? 'slug';
  if (!PARAM.test(param)) throw new TypeError(`${param} is not a route parameter name`);
  const render: RenderOptions = {};
  if (options.resolveLink) render.resolveLink = options.resolveLink;
  if (options.headingOffset !== undefined) render.headingOffset = options.headingOffset;
  const nodes = await walk<T>(options);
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
