// Declarations for the doc check of the parts of VitePress the documentation's code blocks import. VitePress is an
// optional peer of this package and is not installed here, so these stand in for vitepress 1.x.
declare module 'vitepress' {
  export interface SiteConfig {
    title?: string;
    description?: string;
    srcDir?: string;
    outDir?: string;
    cleanUrls?: boolean;
    locales?: Record<string, { label: string; lang?: string; link?: string }>;
    themeConfig?: Record<string, unknown>;
    buildEnd?: (config: unknown) => void | Promise<void>;
  }
  export function defineConfig(config: SiteConfig): SiteConfig;
  export function defineLoader<T>(loader: { watch?: string[]; load(): T | Promise<T> }): { watch?: string[]; load(): T | Promise<T> };
  export function useData(): { params: { value: Record<string, unknown> }; page: { value: { title: string } } };
}
