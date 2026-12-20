import { getLatestNews } from '@/lib/content';
import { formatDate, t, type Locale } from '@/lib/i18n';
import { newsHref } from '@/lib/newsSearch';
import type { Link } from '@/lib/types';
import { SmartLink } from '../SmartLink';
import styles from './LatestNews.module.css';

type Props = { section: { heading?: string; link?: Link | null; count: number }; lang: Locale; id?: string };

export async function LatestNews({ section, lang, id }: Props) {
  const news = await getLatestNews(lang, section.count);
  return (
    <section className="section" id={id}>
      <div className="container">
        {(section.heading || section.link) && (
          <div className="section-head">
            {section.heading && <h2>{section.heading}</h2>}
            {section.link && <SmartLink link={section.link} lang={lang} arrow className="link-arrow" />}
          </div>
        )}
        {news.length ? (
          <ul className={styles.list}>
            {news.map((item) => (
              <li key={item.documentId} className={styles.item}>
                <h3 className={styles.title}>
                  <SmartLink lang={lang} link={{ label: item.title, url: newsHref(item.slug) }} />
                </h3>
                <time dateTime={item.date} className={styles.date}>{formatDate(item.date, lang)}</time>
              </li>
            ))}
          </ul>
        ) : <p className={styles.empty}>{t(lang).noNews}</p>}
      </div>
    </section>
  );
}
