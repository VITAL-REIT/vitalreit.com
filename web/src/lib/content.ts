import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { strapiGet } from './strapi';
import type { Locale } from './i18n';
import { buildReportsTable, type ReportType } from './reports';
import { NEWS_PAGE_SIZE, NEWS_TYPES, searchWords, type NewsQuery } from './newsSearch';
import type {
  Contact, GlossaryTerm, Global, Homepage, InvestorEvent, KeyFigures, LeadershipGroup, NewsArticle, NewsSummary, Page, Person, Property, PropertySummary, ReportFiling,
} from './types';

/** What each page asks Strapi for. Populates are explicit so responses stay small and predictable. */

const one = <T>(res: { data: T } | null) => res?.data ?? null;
const propertyFields = { fields: ['slug', 'name', 'city', 'country'], populate: { images: { fields: ['url', 'alternativeText'] } } };

export async function getGlobal(lang: Locale) {
  return one(await strapiGet<{ data: Global }>('global', {
    locale: lang,
    populate: {
      mainMenu: { populate: ['subLinks'] }, footerNav: true, externalLinks: true, socialLinks: true, newsletter: true,
      supportCards: { populate: ['link'] }, supplementalSchedule: true,
      irContact: { populate: { person: { fields: ['name', 'title'], populate: ['photo'] } } },
    },
  }, 'global'));
}

export async function getKeyFigures(lang: Locale) {
  return one(await strapiGet<{ data: KeyFigures }>('key-figure', {
    locale: lang,
    populate: {
      assetsUnderManagement: true, propertyCount: true, grossLeasableArea: true, regions: true,
      regionalSpread: { populate: ['segments'] }, assetMix: { populate: ['segments'] },
    },
  }, 'key-figure'));
}

/** What to fetch for each section type a page can hold. A dynamic zone's "on" asks for each component's own fields and media. */
const file = { fields: ['url', 'name', 'ext', 'size', 'alternativeText'] };
const sectionsPopulate = {
  on: {
    'sections.hero': { populate: { image: true, link: true, quickLinks: { populate: ['link'] } } },
    'sections.key-figures': true,
    'sections.featured': { populate: { link: true, items: { populate: { image: true, link: true, property: propertyFields } } } },
    'sections.latest-news': { populate: ['link'] },
    'sections.site-block': true,
    'sections.card-grid': { populate: { link: true, cards: { populate: ['link'] } } },
    'sections.media-list': { populate: { link: true, image: true, items: { populate: ['link'] } } },
    'sections.downloads': { populate: {
      highlight: { populate: { file, otherEditions: { populate: { file } } } },
      groups: { populate: { items: { populate: { file } } } },
    } },
    'sections.faq': { populate: ['items'] },
    'sections.cta': { populate: ['link'] },
    'sections.logo-wall': { populate: { partners: { fields: ['name', 'website'], populate: ['logo'] } } },
    'sections.rich-text': true,
    'sections.contact-form': { populate: ['image'] },
    'sections.map': true,
    'sections.investor-events': true,
    'sections.latest-results': { populate: { link: true, rows: { populate: { reportType: { fields: ['name'] } } } } },
    'sections.tables': { populate: { tables: { populate: { rows: true, download: { populate: { file } } } }, card: { populate: ['link'] } } },
    'sections.analysts': { populate: { analysts: { populate: ['logo'] } } },
  },
};

export async function getHomepage(lang: Locale) {
  return one(await strapiGet<{ data: Homepage }>('homepage', {
    locale: lang,
    populate: { seo: true, sections: sectionsPopulate },
  }, 'homepage'));
}

export async function getContact(lang: Locale) {
  return one(await strapiGet<{ data: Contact }>('contact', {
    locale: lang,
    populate: { seo: true, sections: sectionsPopulate },
  }, 'contact'));
}

/** A group's members, in the order set on the group. */
const members = { fields: ['slug', 'name', 'title'], populate: { photo: { fields: ['url', 'alternativeText', 'width', 'height'] } } };
const byOrder = (groups: LeadershipGroup[]) => [...groups].sort((a, b) => a.order - b.order);

/** The groups on the Leadership & trustees page, lowest order first. */
export async function getLeadershipGroups(lang: Locale) {
  const res = await strapiGet<{ data: LeadershipGroup[] }>('leadership-groups', {
    locale: lang, fields: ['name', 'order'], sort: ['order:asc'], pagination: { pageSize: 50 }, populate: { members },
  }, 'leadership-groups');
  return res?.data ?? [];
}

/** One profile, with the groups it belongs to (and their members), or null. */
export async function getPerson(lang: Locale, slug: string) {
  const res = await strapiGet<{ data: Person[] }>('people', {
    locale: lang,
    filters: { slug: { $eq: slug } },
    populate: {
      photo: { fields: ['url', 'alternativeText', 'width', 'height'] }, seo: true,
      leadershipGroups: { fields: ['name', 'order'], populate: { members } },
    },
  }, 'people');
  const person = res?.data?.[0];
  return person ? { ...person, leadershipGroups: byOrder(person.leadershipGroups ?? []) } : null;
}

export async function getPersonSlugs(lang: Locale) {
  const res = await strapiGet<{ data: { slug: string }[] }>('people', {
    locale: lang, fields: ['slug'], pagination: { pageSize: 200 },
  }, 'people');
  return (res?.data ?? []).map((p) => p.slug);
}

/** Every glossary term, A to Z. */
export async function getGlossaryTerms(lang: Locale) {
  const res = await strapiGet<{ data: GlossaryTerm[] }>('glossary-terms', {
    locale: lang, fields: ['term', 'definition'], pagination: { pageSize: 500 },
  }, 'glossary-terms');
  return (res?.data ?? []).sort((a, b) => a.term.localeCompare(b.term, lang));
}

/** The published page at this path ("/about/careers"), or null. */
export async function getPageByPath(lang: Locale, path: string) {
  const res = await strapiGet<{ data: Page[] }>('pages', {
    locale: lang,
    filters: { path: { $eq: path } },
    populate: { seo: true, sections: sectionsPopulate },
  }, 'pages');
  return res?.data?.[0] ?? null;
}

/** Every published page's path, for building the pages ahead of time. */
export async function getPagePaths(lang: Locale) {
  const res = await strapiGet<{ data: { path: string }[] }>('pages', {
    locale: lang, fields: ['path'], pagination: { pageSize: 200 },
  }, 'pages');
  return (res?.data ?? []).map((p) => p.path);
}

/**
 * Investor events around now: the next upcoming one and the latest past ones.
 * "Now" is worked out inside the cache, so the split refreshes with the data (every few minutes).
 */
export async function getInvestorEvents(lang: Locale, count: number) {
  'use cache';
  cacheLife('minutes');
  cacheTag('strapi', 'strapi:investor-events');
  const now = new Date().toISOString();
  const fields = ['title', 'start', 'end', 'description', 'webcastUrl', 'resultsYear', 'resultsQuarter'];
  const [upcoming, past] = await Promise.all([
    strapiGet<{ data: InvestorEvent[] }>('investor-events', {
      locale: lang, fields, filters: { start: { $gte: now } }, sort: ['start:asc'], pagination: { pageSize: 1 },
    }, 'investor-events'),
    strapiGet<{ data: InvestorEvent[] }>('investor-events', {
      locale: lang, fields, filters: { start: { $lt: now } }, sort: ['start:desc'], pagination: { pageSize: Math.max(count, 1) * 4 },
    }, 'investor-events'),
  ]);
  return { next: upcoming?.data?.[0] ?? null, past: past?.data ?? [] };
}

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];

/**
 * The latest quarter that has any document of the given types, with those documents and that quarter's results webcast.
 * Annual documents are not included: the block is about quarterly results.
 */
export async function getLatestResults(lang: Locale, reportTypeIds: string[]) {
  const filings = reportTypeIds.length ? (await strapiGet<{ data: ReportFiling[] }>('reports-filings', {
    locale: lang,
    filters: { reportType: { documentId: { $in: reportTypeIds } }, period: { $in: QUARTERS } },
    sort: ['year:desc', 'period:desc', 'date:desc'],
    pagination: { pageSize: 50 },
    populate: { file, reportType: { fields: ['name'] } },
  }, 'reports-filings'))?.data ?? [] : [];
  const latest = filings[0];
  if (!latest) return null;
  const documents = filings.filter((f) => f.year === latest.year && f.period === latest.period);
  const webcast = (await strapiGet<{ data: InvestorEvent[] }>('investor-events', {
    locale: lang,
    fields: ['title', 'start', 'webcastUrl'],
    filters: { resultsYear: { $eq: latest.year }, resultsQuarter: { $eq: latest.period }, webcastUrl: { $notNull: true } },
    pagination: { pageSize: 1 },
  }, 'investor-events'))?.data?.[0] ?? null;
  return { year: latest.year, quarter: latest.period, documents, webcast };
}

export async function getLatestNews(lang: Locale, count: number) {
  const res = await strapiGet<{ data: NewsSummary[] }>('news-events', {
    locale: lang,
    sort: ['date:desc'],
    pagination: { pageSize: count },
    fields: ['slug', 'title', 'date', 'type'],
    populate: { topics: { fields: ['name'] } },
  }, 'news-events');
  return res?.data ?? [];
}

/** Each search word must appear in the title, the summary or a topic's name. */
const newsFilters = (q: string, type: string) => ({
  ...(type ? { type: { $eq: type } } : {}),
  ...(searchWords(q).length ? { $and: searchWords(q).map((w) => ({ $or: [{ title: { $containsi: w } }, { summary: { $containsi: w } }, { topics: { name: { $containsi: w } } }] })) } : {}),
});

type NewsPage = { data: NewsSummary[]; meta: { pagination: { page: number; pageCount: number; total: number } } };

/**
 * One page of News & Events (3.2 wireframe), newest first. Each search word must appear in the title, the summary
 * or a topic's name. A page past the end shows the last page.
 */
export async function searchNews(lang: Locale, { q, type, page }: NewsQuery) {
  const filters = newsFilters(q, type ? NEWS_TYPES[type] : '');
  const get = (p: number) => strapiGet<NewsPage>('news-events', {
    locale: lang, filters, sort: ['date:desc', 'title:asc'], pagination: { page: p, pageSize: NEWS_PAGE_SIZE },
    fields: ['slug', 'title', 'date', 'type'], populate: { topics: { fields: ['name'] } },
  }, 'news-events');
  let res = await get(page);
  const pageCount = res?.meta.pagination.pageCount ?? 0;
  if (pageCount && page > pageCount) res = await get(pageCount);
  return { items: res?.data ?? [], page: res?.meta.pagination.page ?? 1, pageCount, total: res?.meta.pagination.total ?? 0 };
}

/** One article's page (3.2.X wireframe), or null. */
export async function getNewsArticle(lang: Locale, slug: string) {
  const image = { fields: ['url', 'alternativeText', 'width', 'height'] };
  const res = await strapiGet<{ data: NewsArticle[] }>('news-events', {
    locale: lang,
    filters: { slug: { $eq: slug } },
    populate: {
      topics: { fields: ['name'] }, heroImage: image, seo: true, attachments: file,
      body: { on: { 'article.text': true, 'article.media': { populate: { file: { fields: ['url', 'alternativeText', 'width', 'height', 'mime'] } } }, 'article.quote': true, 'article.callout': true } },
    },
  }, 'news-events');
  return res?.data?.[0] ?? null;
}

/** Every article's slug, for building the pages ahead of time. Strapi returns at most 100 a request. */
export async function getNewsSlugs(lang: Locale) {
  const slugs: string[] = [];
  for (let page = 1; page <= 50; page++) {
    const res = await strapiGet<{ data: { slug: string }[]; meta: { pagination: { pageCount: number } } }>('news-events', {
      locale: lang, fields: ['slug'], sort: ['date:desc'], pagination: { page, pageSize: 100 },
    }, 'news-events');
    slugs.push(...(res?.data ?? []).map((n) => n.slug));
    if (!res || page >= res.meta.pagination.pageCount) break;
  }
  return slugs;
}

/** Related news: the latest articles sharing a topic with this one, topped up with the latest news. */
export async function getRelatedNews(lang: Locale, article: NewsArticle, count = 3) {
  const query = (filters: object) => strapiGet<{ data: NewsSummary[] }>('news-events', {
    locale: lang, filters: { documentId: { $ne: article.documentId }, ...filters }, sort: ['date:desc'],
    pagination: { pageSize: count }, fields: ['slug', 'title', 'date', 'type'],
  }, 'news-events');
  const topicIds = article.topics.map((t) => t.documentId);
  const related = topicIds.length ? (await query({ topics: { documentId: { $in: topicIds } } }))?.data ?? [] : [];
  if (related.length >= count) return related;
  const latest = (await query({}))?.data ?? [];
  return [...related, ...latest.filter((n) => !related.some((r) => r.documentId === n.documentId))].slice(0, count);
}

/** The Reports & Filings table: every report type and every filing (asked for page by page, 100 at a time). */
export async function getReportsTable(lang: Locale) {
  const types = (await strapiGet<{ data: ReportType[] }>('report-types', {
    locale: lang, fields: ['name', 'frequency', 'order'], sort: ['order:asc'], pagination: { pageSize: 100 },
  }, 'report-types'))?.data ?? [];
  const filings: ReportFiling[] = [];
  for (let page = 1; page <= 50; page++) {
    const res = await strapiGet<{ data: ReportFiling[]; meta: { pagination: { pageCount: number } } }>('reports-filings', {
      locale: lang, fields: ['title', 'year', 'period', 'date', 'externalUrl'], sort: ['year:desc', 'date:desc'],
      populate: { file: { fields: ['url', 'ext', 'size'] }, reportType: { fields: ['name'] } }, pagination: { page, pageSize: 100 },
    }, 'reports-filings');
    filings.push(...(res?.data ?? []));
    if (!res || page >= res.meta.pagination.pageCount) break;
  }
  return buildReportsTable(types, filings, lang);
}

/** Site search: `limit` news matches from `start` (newest first), and how many match in all. */
export async function searchNewsRange(lang: Locale, q: string, start: number, limit: number) {
  const res = await strapiGet<{ data: NewsSummary[]; meta: { pagination: { total: number } } }>('news-events', {
    locale: lang, filters: newsFilters(q, ''), sort: ['date:desc', 'title:asc'], pagination: { start, limit: Math.max(limit, 1) },
    fields: ['slug', 'title', 'date', 'type'],
  }, 'news-events');
  return { items: limit > 0 ? res?.data ?? [] : [], total: res?.meta.pagination.total ?? 0 };
}

/** Site search: Reports & Filings documents whose title or type has every word (at most 50, newest first). */
export async function searchDocuments(lang: Locale, q: string) {
  const words = searchWords(q);
  if (!words.length) return [];
  const res = await strapiGet<{ data: (ReportFiling & { reportType?: { documentId: string; name: string } | null })[] }>('reports-filings', {
    locale: lang, sort: ['year:desc', 'date:desc'], pagination: { pageSize: 50 },
    filters: { $and: words.map((w) => ({ $or: [{ title: { $containsi: w } }, { reportType: { name: { $containsi: w } } }] })) },
    fields: ['title', 'year', 'period', 'date', 'externalUrl'], populate: { file: { fields: ['url', 'ext', 'size'] }, reportType: { fields: ['name'] } },
  }, 'reports-filings');
  return res?.data ?? [];
}

/** Site search: every page with its sections, for searching their text. */
export async function getSearchablePages(lang: Locale) {
  const res = await strapiGet<{ data: Page[] }>('pages', {
    locale: lang, populate: { seo: true, sections: sectionsPopulate }, pagination: { pageSize: 100 },
  }, 'pages');
  return res?.data ?? [];
}

export async function getPropertiesInDevelopment(lang: Locale) {
  const res = await strapiGet<{ data: PropertySummary[] }>('properties', {
    locale: lang,
    filters: { stage: { $ne: 'Completed' } },
    sort: ['name:asc'],
    pagination: { pageSize: 50 },
    ...propertyFields,
  }, 'properties');
  return res?.data ?? [];
}

/** Every property, for Our Properties (filtered in lib/propertySearch.ts). Strapi returns at most 100 a request, so this asks page by page. */
export async function getAllProperties(lang: Locale) {
  const all: PropertySummary[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await strapiGet<{ data: PropertySummary[]; meta: { pagination: { pageCount: number } } }>('properties', {
      locale: lang,
      fields: ['slug', 'name', 'city', 'region', 'country', 'propertyType', 'address'],
      populate: { images: { fields: ['url', 'alternativeText', 'width', 'height'] } },
      sort: ['name:asc'],
      pagination: { page, pageSize: 100 },
    }, 'properties');
    all.push(...(res?.data ?? []));
    if (!res || page >= res.meta.pagination.pageCount) break;
  }
  return all;
}

/** One property's page (2.1.X wireframe), or null. */
export async function getProperty(lang: Locale, slug: string) {
  const image = { fields: ['url', 'alternativeText', 'width', 'height'] };
  const res = await strapiGet<{ data: Property[] }>('properties', {
    locale: lang,
    filters: { slug: { $eq: slug } },
    populate: { images: image, overviewImage: image, locationDetails: true, supplementalSchedule: true, seo: true },
  }, 'properties');
  return res?.data?.[0] ?? null;
}
