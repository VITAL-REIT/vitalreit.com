'use client';

import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { newsQueryString, type NewsQuery, type NewsTypeKey } from '@/lib/newsSearch';
import { ChevronDown, Search } from './Icons';
import styles from './NewsFilters.module.css';

type Words = { searchNews: string; searchNewsPlaceholder: string; searchNewsHint: string; search: string; contentType: string; allUpdates: string };

/**
 * News & Events' search box and Content type dropdown (3.2 wireframe). Like the property filters, a plain GET form
 * that works without JavaScript; with it, the dropdown applies as soon as it changes and empty values stay out of the URL.
 * A new search or type goes back to page 1.
 */
export function NewsFilters({ action, query, types, words }: {
  action: string; query: Omit<NewsQuery, 'page'>; types: { value: NewsTypeKey; label: string }[]; words: Words;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);

  const apply = () => {
    const data = new FormData(form.current!);
    const value = (key: string) => String(data.get(key) ?? '').trim();
    router.push(`${action}${newsQueryString({ q: value('q'), type: value('type') as NewsTypeKey | '' })}`, { scroll: false });
  };

  return (
    <form ref={form} action={action} method="get" className={styles.form} onSubmit={(e) => { e.preventDefault(); apply(); }}>
      <div>
        <label htmlFor="news-search" className={styles.label}>{words.searchNews}</label>
        <div className={styles.searchBox}>
          <input id="news-search" key={query.q} type="search" name="q" defaultValue={query.q} placeholder={words.searchNewsPlaceholder}
            className={styles.input} maxLength={100} aria-describedby="news-search-hint" />
          <button type="submit" className={styles.searchButton}><Search /><span className="visually-hidden">{words.search}</span></button>
        </div>
        <p id="news-search-hint" className={styles.hint}>{words.searchNewsHint}</p>
      </div>
      <div>
        <label htmlFor="news-type" className={styles.label}>{words.contentType}</label>
        <div className={styles.selectWrap}>
          <select id="news-type" name="type" key={query.type} defaultValue={query.type} className={styles.select} onChange={apply}>
            <option value="">{words.allUpdates}</option>
            {types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <ChevronDown className={styles.chevron} />
        </div>
      </div>
    </form>
  );
}
