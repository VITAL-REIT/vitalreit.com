import NextLink from 'next/link';
import { t, type Locale } from '@/lib/i18n';
import { ArrowLeft, ArrowRight } from './Icons';
import styles from './Pagination.module.css';

/** The page numbers to show: the first and last three, and the pages either side of the current one, with "…" for gaps. */
export function pageList(current: number, count: number): (number | null)[] {
  const keep = (n: number) => n <= 3 || n > count - 3 || Math.abs(n - current) <= 1;
  const list: (number | null)[] = [];
  for (let n = 1; n <= count; n++) {
    if (keep(n)) list.push(n);
    else if (list[list.length - 1] !== null) list.push(null);
  }
  return list;
}

/**
 * Previous · 1 2 3 … 8 9 10 · Next (Our Properties, News and Search wireframes). Nothing when there is only one page.
 * `href` gives each page's URL, so the list keeps its filters.
 */
export function Pagination({ page, pageCount, href, lang }: { page: number; pageCount: number; href: (page: number) => string; lang: Locale }) {
  if (pageCount <= 1) return null;
  const words = t(lang);
  return (
    <nav className={styles.pagination} aria-label={words.pages}>
      {page > 1
        ? <NextLink href={href(page - 1)} className={styles.step}><ArrowLeft />{words.previous}</NextLink>
        : <span className={styles.step} aria-hidden="true" />}
      <ol className={styles.pages}>
        {pageList(page, pageCount).map((n, i) => (
          <li key={n ?? `gap-${i}`}>
            {n === null ? <span className={styles.gap}>…</span> : (
              <NextLink href={href(n)} className={styles.page} aria-current={n === page ? 'page' : undefined}
                aria-label={words.pageNumber.replace('{page}', String(n))}>{n}</NextLink>
            )}
          </li>
        ))}
      </ol>
      {page < pageCount
        ? <NextLink href={href(page + 1)} className={`${styles.step} ${styles.next}`}>{words.next}<ArrowRight /></NextLink>
        : <span className={styles.step} aria-hidden="true" />}
    </nav>
  );
}
