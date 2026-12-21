import { searchWords } from './newsSearch';
import { fold } from './text';
import type { Page, PropertySummary, Section } from './types';

/**
 * Site search (6.1 wireframe). The query lives in the URL (/search?q=distributions&tab=news&page=2).
 * Pages and properties are searched here (all their text, accents ignored); news and documents by Strapi.
 * Order on All: pages, properties, documents, then news; within pages and properties, title matches come first.
 */
export const SEARCH_PAGE_SIZE = 10;
export const TABS = ['all', 'properties', 'news'] as const;
export type SearchTab = (typeof TABS)[number];
export type SearchQuery = { q: string; tab: SearchTab; page: number };
export type SearchResult = { kind: 'page' | 'property' | 'news' | 'document'; key: string; title: string; text?: string | null; href: string; external?: boolean };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? '';

export function readSearchQuery(params: Record<string, string | string[] | undefined>): SearchQuery {
  const page = Number.parseInt(first(params.page), 10);
  const tab = first(params.tab) as SearchTab;
  return { q: first(params.q).slice(0, 100), tab: TABS.includes(tab) ? tab : 'all', page: page > 0 ? page : 1 };
}

export function searchQueryString({ q, tab, page }: Partial<SearchQuery>): string {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (tab && tab !== 'all') params.set('tab', tab);
  if (page && page > 1) params.set('page', String(page));
  const s = params.toString();
  return s ? `?${s}` : '';
}

const matcher = (q: string) => {
  const words = searchWords(fold(q));
  return (...texts: (string | null | undefined)[]) => {
    const text = fold(texts.filter(Boolean).join(' '));
    return words.length > 0 && words.every((w) => text.includes(w));
  };
};

/** Every bit of readable text in a section (headings, intros, cards, rich text…), skipping links' addresses and settings. */
const TEXT_KEYS = new Set(['heading', 'title', 'subtitle', 'intro', 'text', 'question', 'quote', 'body', 'answer', 'items', 'cards', 'children', 'groups', 'tables', 'rows', 'label', 'value', 'analysts', 'firm', 'analyst', 'highlight', 'card']);
function sectionText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(sectionText).join(' ');
  if (value && typeof value === 'object') return Object.entries(value).filter(([k]) => TEXT_KEYS.has(k)).map(([, v]) => sectionText(v)).join(' ');
  return '';
}

const snippet = (text: string) => (text.length > 180 ? `${text.slice(0, 177).replace(/\s+\S*$/, '')}…` : text);

/**
 * Pages whose title, intro or description match, and sections with a heading whose text matches (linked to the
 * section's anchor). A match only in a section without a heading counts for its page.
 */
export function searchPages(pages: Page[], q: string, anchors: (sections: Section[]) => (string | undefined)[]): SearchResult[] {
  const matches = matcher(q);
  const titled: SearchResult[] = [];
  const rest: SearchResult[] = [];
  for (const page of pages) {
    if (page.template === 'Search results') continue;
    const sections = page.sections ?? [];
    const ids = anchors(sections);
    const found = sections.flatMap((s, i) => {
      const heading = 'heading' in s ? s.heading : undefined;
      const text = sectionText(s);
      if (!matches(text)) return [];
      return [{ s, heading, id: ids[i], text }];
    });
    const description = page.intro || page.seo?.metaDescription;
    if (matches(page.title, description) || found.some((f) => !f.heading || !f.id)) {
      (matches(page.title) ? titled : rest).push({ kind: 'page', key: page.path, title: page.title, text: description, href: page.path });
    }
    for (const f of found) {
      if (!f.heading || !f.id) continue;
      const intro = 'intro' in f.s && typeof f.s.intro === 'string' ? f.s.intro : snippet(f.text.replace(f.heading, '').trim());
      (matches(f.heading) ? titled : rest).push({ kind: 'page', key: `${page.path}#${f.id}`, title: f.heading, text: intro, href: `${page.path}#${f.id}` });
    }
  }
  return [...titled, ...rest];
}

export function searchPropertyList(all: PropertySummary[], q: string, href: (slug: string) => string): SearchResult[] {
  const matches = matcher(q);
  const found = all.filter((p) => matches(p.name, p.city, p.region, p.country, p.propertyType, p.address));
  const result = (p: PropertySummary): SearchResult => ({ kind: 'property', key: p.slug, title: p.name, text: [p.city, p.country].filter(Boolean).join(', '), href: href(p.slug) });
  return [...found.filter((p) => matches(p.name)), ...found.filter((p) => !matches(p.name))].map(result);
}
