/**
 * News & Events' search, content type and page, kept in the URL (?q=distribution&type=press-release&page=2)
 * so a filtered list can be bookmarked or shared. Strapi does the searching and paging (lib/content.ts searchNews),
 * because news keeps growing for years.
 */
export const NEWS_PAGE_SIZE = 15;

/** The news type field's choices in Strapi, by their URL value. */
export const NEWS_TYPES = { 'press-release': 'Press release', 'company-update': 'Company update' } as const;
export type NewsTypeKey = keyof typeof NEWS_TYPES;

export type NewsQuery = { q: string; type: NewsTypeKey | ''; page: number };
type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? '';

/** Reads the URL. An unknown type (an old link, a typo) is ignored rather than showing nothing. */
export function readNewsQuery(params: SearchParams): NewsQuery {
  const page = Number.parseInt(first(params.page), 10);
  const type = first(params.type);
  return { q: first(params.q).slice(0, 100), type: type in NEWS_TYPES ? (type as NewsTypeKey) : '', page: page > 0 ? page : 1 };
}

/** "?q=…&type=…&page=2", leaving out empty values and page 1. */
export function newsQueryString({ q, type, page }: Partial<NewsQuery>): string {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (type) params.set('type', type);
  if (page && page > 1) params.set('page', String(page));
  const s = params.toString();
  return s ? `?${s}` : '';
}

/**
 * The search box's words (at most five), each of which must match. A plural "s" on a longer word is dropped,
 * so "distributions" also finds "distribution" and "results" finds "result".
 */
export const searchWords = (q: string) => q.split(/\s+/).filter(Boolean).slice(0, 5)
  .map((w) => (w.length >= 5 && /[^s]s$/i.test(w) ? w.slice(0, -1) : w));

/** News articles' own pages live under the News & Events page. */
export const NEWS_PATH = '/investors/news-events';
export const newsHref = (slug: string) => `${NEWS_PATH}/${slug}`;
