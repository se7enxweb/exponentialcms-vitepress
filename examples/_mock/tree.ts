/**
 * A content tree for the examples: a mock site that answers the cursor walk of @exponentialcms/query (the operation
 * ExponentialWalkChildren that defineExponentialLoader() and exponentialPaths() send) the way Exponential does, with
 * first/after cursors, class filters, a depth, languages and the read rights of the anonymous user (a node it may not
 * read is simply not in the list).
 *
 *   const tree = contentTree([{ id: 312, name: 'Ten minutes of mobility', urlAlias: 'fitness/ten-minutes-of-mobility' }]);
 *   const client = createClient({ url: 'https://www.example.com', fetch: tree.site.fetch });
 */
import { mockSite, type MockSite } from './site.js';

/** One content of the tree, as the walk returns it. */
export interface TreeNode {
  id: number;
  name: string;
  urlAlias: string | null;
  classIdentifier?: string;
  /** The depth below the walked parent (1: a child). */
  depth?: number;
  /** Translations: language code to name. */
  names?: Record<string, string>;
  /** The XML of the rich text field `body` (class ng_article). */
  body?: string | null;
  /** More fields of the class, returned as they are. */
  fields?: Record<string, unknown>;
}

export interface ContentTree {
  site: MockSite;
  nodes: TreeNode[];
  /** What the walk asked for, request by request. */
  variables: Record<string, unknown>[];
}

export interface TreeOptions {
  /** Answer `children: null` (the parent cannot be read). */
  unreadable?: boolean;
  /** Repeat the first cursor on the second page (a broken or changing list). */
  repeatCursor?: boolean;
}

/** A tree below node 89 (the "Articles" folder of the demo). */
export function contentTree(nodes: TreeNode[], options: TreeOptions = {}): ContentTree {
  const variables: Record<string, unknown>[] = [];
  const site = mockSite({
    operations: {
      ExponentialWalkChildren: (request) => {
        const v = request.variables ?? {};
        variables.push(v);
        if (options.unreadable) return { data: { children: null } };
        const depth = Number(v['depth'] ?? 1);
        const classes = v['classes'] as string[] | undefined;
        const language = v['language'] as string | undefined;
        let list = nodes.filter((n) => (n.depth ?? 1) <= depth && (!classes || classes.includes(n.classIdentifier ?? 'ng_article')));
        if (v['sortOrder'] === 'DESC') list = [...list].reverse();
        const first = Number(v['first'] ?? 25);
        const start = typeof v['after'] === 'string' ? Number(atob(v['after']).replace('exp:', '')) : 0;
        const page = list.slice(start, start + first);
        const end = start + page.length;
        const hasNextPage = end < list.length;
        const endCursor = options.repeatCursor && start > 0 ? btoa(`exp:${first}`) : btoa(`exp:${end}`);
        return {
          data: {
            children: {
              pageInfo: { hasNextPage, endCursor: page.length > 0 ? endCursor : null },
              nodes: page.map((n) => ({
                id: n.id,
                remoteId: `remote-${n.id}`,
                modified: '2026-11-30T09:15:02+00:00',
                location: { id: n.id + 556 },
                name: (language && n.names?.[language]) ?? n.name,
                urlAlias: n.urlAlias,
                ...(n.body === undefined ? {} : { body: n.body === null ? null : { xml: n.body } }),
                ...(n.fields ?? {}),
              })),
            },
          },
          cacheTags: ['ez-all', 'pl89', ...page.map((n) => `c${n.id}`)],
        };
      },
    },
  });
  return { site, nodes, variables };
}

/** Rich text of the demo articles, as the server stores it (ezxmltext). */
export const BODY =
  '<section><paragraph>Mobility work keeps joints <strong>healthy</strong>. ' +
  'Read <link url_id="7" href="/fitness">the fitness intro</link> first.</paragraph>' +
  '<section><header>Warm up</header><paragraph>Two minutes of easy movement.</paragraph></section></section>';

/** Ten demo articles below node 89, three of them one level deeper. */
export function demoArticles(): TreeNode[] {
  const titles = [
    ['Ten minutes of mobility', 'fitness/ten-minutes-of-mobility'],
    ['Breakfast that lasts', 'healthy-eating/breakfast-that-lasts'],
    ['Green lentil soup', 'recipes/green-lentil-soup'],
    ['Sleep and recovery', 'fitness/sleep-and-recovery'],
    ['Running in winter', 'fitness/running-in-winter'],
    ['Five pantry staples', 'healthy-eating/five-pantry-staples'],
    ['Overnight oats', 'recipes/overnight-oats'],
  ] as const;
  const articles: TreeNode[] = titles.map(([name, urlAlias], i) => ({ id: 312 + i, name, urlAlias, body: BODY, names: { 'ger-DE': `${name} (DE)` } }));
  articles.push(
    { id: 400, name: 'Fitness', urlAlias: 'fitness', classIdentifier: 'folder' },
    { id: 401, name: 'Stretching 2026', urlAlias: 'fitness/2026/stretching', depth: 2, body: BODY },
    { id: 402, name: 'Stretching 2025', urlAlias: 'fitness/2025/stretching', depth: 2, body: BODY },
  );
  return articles;
}
