import NextLink from 'next/link';
import { searchNews } from '@/lib/content';
import { formatDate, localizeHref, t, type Locale } from '@/lib/i18n';
import { NEWS_TYPES, newsHref, newsQueryString, readNewsQuery, type NewsTypeKey } from '@/lib/newsSearch';
import type { NewsSummary } from '@/lib/types';
import { NewsFilters } from './NewsFilters';
import { Pagination } from './Pagination';
import styles from './NewsSearch.module.css';

/**
 * News & Events (3.2 wireframe): search and content type, then this page's articles under year headings, newest first.
 * Reads the URL's filters, so it renders per request; the page around it stays prebuilt.
 * (Vital may switch the page numbers to a "Show more" button; only the Pagination line would change.)
 */
export async function NewsSearch({ searchParams, path, lang }: { searchParams: Promise<Record<string, string | string[] | undefined>>; path: string; lang: Locale }) {
  const words = t(lang);
  const query = readNewsQuery(await searchParams);
  const result = await searchNews(lang, query);
  const action = localizeHref(path, lang);
  const typeWords: Record<NewsTypeKey, string> = { 'press-release': words.pressRelease, 'company-update': words.companyUpdate };
  const types = (Object.keys(NEWS_TYPES) as NewsTypeKey[]).map((value) => ({ value, label: typeWords[value] }));

  return (
    <section className={`container ${styles.search}`} id="news">
      <NewsFilters action={action} query={{ q: query.q, type: query.type }} types={types} words={{
        searchNews: words.searchNews, searchNewsPlaceholder: words.searchNewsPlaceholder, searchNewsHint: words.searchNewsHint,
        search: words.search, contentType: words.contentType, allUpdates: words.allUpdates,
      }} />

      <div className={styles.results} aria-live="polite">
        {result.total === 0 ? (
          <p className={styles.empty}>
            {query.q || query.type ? <>{words.noNewsMatch} <NextLink href={action} className="link-arrow">{words.clearFilters}</NextLink></> : words.noNews}
          </p>
        ) : byYear(result.items).map(([year, items]) => (
          <div key={year} className={styles.year}>
            <h2 className={styles.yearHeading}>{year}</h2>
            <ul>
              {items.map((item) => (
                <li key={item.documentId} className={styles.item}>
                  {/* The first topic, as in the wireframe; the type when the article has none. */}
                  <p className={styles.label}>{item.topics?.[0]?.name ?? item.type}</p>
                  <h3 className={styles.title}><NextLink href={localizeHref(newsHref(item.slug), lang)}>{item.title}</NextLink></h3>
                  <time dateTime={item.date} className={styles.date}>{formatDate(item.date, lang)}</time>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className={styles.pagination}>
        <Pagination page={result.page} pageCount={result.pageCount} href={(page) => `${action}${newsQueryString({ ...query, page })}#news`} lang={lang} />
      </div>
    </section>
  );
}

/** Articles (already newest first) grouped by the year of their date. */
function byYear(items: NewsSummary[]) {
  const groups = new Map<string, NewsSummary[]>();
  for (const item of items) {
    const year = item.date.slice(0, 4);
    groups.set(year, [...(groups.get(year) ?? []), item]);
  }
  return [...groups];
}
