import NextLink from 'next/link';
import { getRelatedNews } from '@/lib/content';
import { formatDate, formatLongDate, localizeHref, t, type Locale } from '@/lib/i18n';
import { NEWS_PATH, newsHref } from '@/lib/newsSearch';
import { fileHref } from '@/lib/strapi';
import type { NewsArticle as Article } from '@/lib/types';
import { ArticleBody } from './ArticleBody';
import { Media } from './Media';
import { ShareLinks } from './ShareLinks';
import { SmartLink } from './SmartLink';
import styles from './NewsArticle.module.css';

/** The news type as shown on the site (Strapi stores the English value). */
export function newsTypeLabel(type: string, lang: Locale) {
  const words = t(lang);
  return type === 'Company update' ? words.companyUpdate : type === 'Press release' ? words.pressRelease : type;
}

/**
 * A news article (3.2.X wireframe): centred date, title, summary and tags; the hero image; the body in a narrow column;
 * any attachments; the share row; then Related news.
 */
export async function NewsArticle({ article, lang }: { article: Article; lang: Locale }) {
  const words = t(lang);
  const related = await getRelatedNews(lang, article);
  const attachments = (article.attachments ?? []).filter((a) => fileHref({ file: a }));

  return (
    <>
      <article>
        <header className={`container ${styles.head}`}>
          <time dateTime={article.date} className={styles.date}>{formatLongDate(article.date, lang)}</time>
          <h1 className={styles.title}>{article.title}</h1>
          {article.summary && <p className={styles.summary}>{article.summary}</p>}
          <ul className={styles.tags}>
            {[newsTypeLabel(article.type, lang), ...article.topics.map((topic) => topic.name)].map((tag) => <li key={tag} className={styles.tag}>{tag}</li>)}
          </ul>
        </header>

        {article.heroImage && <div className={`container ${styles.heroWrap}`}><Media media={article.heroImage} lang={lang} className={styles.hero} /></div>}

        <div className={`container ${styles.content}`}>
          <ArticleBody blocks={article.body ?? []} lang={lang} />
          <div className={styles.column}>
            {attachments.length > 0 && (
              <div className={styles.attachments}>
                <h2 className={styles.attachmentsHeading}>{words.attachments}</h2>
                <ul>
                  {attachments.map((a) => (
                    <li key={a.url}><SmartLink link={{ label: a.name, url: fileHref({ file: a })! }} lang={lang} arrow className="link-arrow" /></li>
                  ))}
                </ul>
              </div>
            )}
            <div className={styles.share}>
              <ShareLinks title={article.title} words={{ share: words.share, copyLink: words.copyLink, linkCopied: words.linkCopied, shareOn: words.shareOn }} />
            </div>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className={`section ${styles.related}`}>
          <div className="container">
            <div className="section-head">
              <h2>{words.relatedNews}</h2>
              <SmartLink link={{ label: words.readAllNews, url: NEWS_PATH }} lang={lang} arrow className="link-arrow" />
            </div>
            <ul className={styles.relatedList}>
              {related.map((item) => (
                <li key={item.documentId} className={styles.relatedItem}>
                  <h3 className={styles.relatedTitle}><NextLink href={localizeHref(newsHref(item.slug), lang)}>{item.title}</NextLink></h3>
                  <p className={styles.relatedMeta}>{newsTypeLabel(item.type, lang)} — <time dateTime={item.date}>{formatDate(item.date, lang)}</time></p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
