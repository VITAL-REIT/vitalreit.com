import NextLink from 'next/link';
import { getAllProperties, getSearchablePages, searchDocuments, searchNewsRange } from '@/lib/content';
import { formatLongDate, localizeHref, t, type Locale } from '@/lib/i18n';
import { newsHref } from '@/lib/newsSearch';
import { fileInfo } from '@/lib/reports';
import { SEARCH_PAGE_SIZE, readSearchQuery, searchPages, searchPropertyList, searchQueryString, type SearchQuery, type SearchResult, type SearchTab } from '@/lib/siteSearch';
import { fileHref } from '@/lib/strapi';
import { Search } from './Icons';
import { newsTypeLabel } from './NewsArticle';
import { Pagination } from './Pagination';
import { propertyHref } from './PropertySearch';
import { sectionAnchors } from './sections/Sections';
import styles from './SiteSearch.module.css';

/**
 * Search results (6.1 wireframe): the search box, the count and All / Properties / News tabs, then 10 results a page.
 * Reads the URL, so it renders per request; the page heading around it stays prebuilt.
 * A plain GET form: works without JavaScript.
 */
export async function SiteSearch({ searchParams, path, lang }: { searchParams: Promise<Record<string, string | string[] | undefined>>; path: string; lang: Locale }) {
  const words = t(lang);
  const query = readSearchQuery(await searchParams);
  const action = localizeHref(path, lang);
  const result = query.q ? await search(query, lang) : null;
  const href = (changes: Partial<SearchQuery>) => `${action}${searchQueryString({ ...query, page: 1, ...changes })}`;
  const tabs: [SearchTab, string][] = [['all', words.tabAll], ['properties', words.tabProperties], ['news', words.tabNews]];
  const kinds = { page: words.kindPage, property: words.kindProperty, news: words.kindNews, document: words.kindDocument };

  return (
    <section className={`container ${styles.search}`}>
      <form action={action} method="get" role="search" className={styles.form}>
        <label htmlFor="site-search" className="visually-hidden">{words.searchSite}</label>
        <input id="site-search" key={query.q} type="search" name="q" defaultValue={query.q} placeholder={words.searchSite} className={styles.input} maxLength={100} />
        {query.tab !== 'all' && <input type="hidden" name="tab" value={query.tab} />}
        <button type="submit" className={styles.button}><Search /><span className="visually-hidden">{words.search}</span></button>
      </form>

      {result && (
        <>
          <div className={styles.bar}>
            <p className={styles.count} aria-live="polite">
              {(result.total === 1 ? words.oneResultFor : words.resultsFor).replace('{count}', String(result.total)).replace('{q}', query.q)}
            </p>
            <nav aria-label={words.searchTabs}>
              <ul className={styles.tabs}>
                {tabs.map(([tab, label]) => (
                  <li key={tab}><NextLink href={href({ tab })} className={styles.tab} aria-current={query.tab === tab ? 'page' : undefined}>{label}</NextLink></li>
                ))}
              </ul>
            </nav>
          </div>

          {result.items.length ? (
            <ul className={styles.results}>
              {result.items.map((item) => (
                <li key={`${item.kind}-${item.key}`} className={styles.item}>
                  <p className={styles.kind}>{kinds[item.kind]}</p>
                  <h2 className={styles.title}>
                    {item.external
                      ? <a href={item.href} target="_blank" rel="noopener noreferrer">{item.title}</a>
                      : <NextLink href={localizeHref(item.href, lang)}>{item.title}</NextLink>}
                  </h2>
                  {item.text && <p className={styles.text}>{item.text}</p>}
                </li>
              ))}
            </ul>
          ) : <p className={styles.empty}>{words.noResults.replace('{q}', query.q)}</p>}

          <div className={styles.pagination}>
            <Pagination page={result.page} pageCount={result.pageCount} href={(page) => href({ tab: query.tab, page })} lang={lang} />
          </div>
        </>
      )}
    </section>
  );
}

/** One page of results. Pages, properties and documents are all known up front; news fills the rest from Strapi. */
async function search(query: SearchQuery, lang: Locale) {
  const { q, tab } = query;
  const [pages, properties, documents] = await Promise.all([
    tab === 'all' ? getSearchablePages(lang) : [],
    tab !== 'news' ? getAllProperties(lang) : [],
    tab === 'all' ? searchDocuments(lang, q) : [],
  ]);
  const local: SearchResult[] = [
    ...searchPages(pages, q, sectionAnchors),
    ...searchPropertyList(properties, q, propertyHref),
    ...documents.flatMap((d) => {
      const href = fileHref({ file: d.file, url: d.externalUrl });
      if (!href) return [];
      const when = d.period === 'Annual' ? String(d.year) : `${d.period} ${d.year}`;
      return [{ kind: 'document' as const, key: d.documentId, title: d.title, href, external: true,
        text: [d.reportType?.name, when, fileInfo(d.file ?? null, href, lang)].filter(Boolean).join(' · ') }];
    }),
  ];

  const pageOf = async (page: number) => {
    const start = (page - 1) * SEARCH_PAGE_SIZE;
    const items = local.slice(start, start + SEARCH_PAGE_SIZE);
    const news = tab === 'properties' ? { items: [], total: 0 } : await searchNewsRange(lang, q, Math.max(0, start - local.length), SEARCH_PAGE_SIZE - items.length);
    const total = local.length + news.total;
    return { page, total, pageCount: Math.max(1, Math.ceil(total / SEARCH_PAGE_SIZE)), items: [...items, ...news.items.map((n): SearchResult => ({
      kind: 'news', key: n.documentId, title: n.title, href: newsHref(n.slug), text: `${newsTypeLabel(n.type, lang)} · ${formatLongDate(n.date, lang)}`,
    }))] };
  };
  const result = await pageOf(query.page);
  // A page past the end (an old link) shows the last page.
  return result.page > result.pageCount ? pageOf(result.pageCount) : result;
}
