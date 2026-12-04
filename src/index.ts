/**
 * @exponentialcms/vitepress: Exponential content in VitePress sites. Data loaders for *.data.ts files, route paths
 * for [slug].paths.ts files with rich text as Markdown that VitePress cannot compile as a Vue template.
 */
export { defineExponentialLoader, exponentialPaths } from './loader.js';
export type {
  ExponentialDataLoader,
  ExponentialLoaderOptions,
  ExponentialNode,
  ExponentialPathsOptions,
  ExponentialRoute,
  ExponentialWalkOptions,
} from './loader.js';
export { richTextMarkdown, vitepressSafeMarkdown } from './markdown.js';
export type { RichTextInput } from './markdown.js';
export { safeSlug } from './slug.js';
