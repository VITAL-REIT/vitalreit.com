import NextLink from 'next/link';
import { getAllProperties } from '@/lib/content';
import { localizeHref, t, type Locale } from '@/lib/i18n';
import { queryString, readQuery, searchProperties, type PropertyQuery } from '@/lib/propertySearch';
import { ArrowUpRight } from './Icons';
import { Media } from './Media';
import { Pagination } from './Pagination';
import { PropertyFilters } from './PropertyFilters';
import styles from './PropertySearch.module.css';

/** A property's own page. Properties share /portfolio/ with the Portfolio pages (their slugs can't be "our-properties" or "developments"). */
export const propertyHref = (slug: string) => `/portfolio/${slug}`;

/**
 * Our Properties (2.1 wireframe): filters and search, the count, then this page's properties under their region headings.
 * Reads the URL's filters, so it renders per request; the page around it stays prebuilt.
 */
export async function PropertySearch({ searchParams, path, lang }: { searchParams: Promise<Record<string, string | string[] | undefined>>; path: string; lang: Locale }) {
  const words = t(lang);
  const result = searchProperties(await getAllProperties(lang), readQuery(await searchParams));
  const action = localizeHref(path, lang);
  const href = (changes: Partial<PropertyQuery>) => `${action}${queryString({ ...result.query, ...changes })}#properties`;
  const count = (n: number) => (n === 1 ? words.oneProperty : words.manyProperties.replace('{count}', String(n)));
  const filtered = Object.values(result.query).some(Boolean);

  return (
    <section className={`container ${styles.search}`} id="properties">
      <PropertyFilters action={action} query={result.query} options={result.options} words={{
        filterBy: words.filterBy, allLocations: words.allLocations, allProvinces: words.allProvinces, allTypes: words.allTypes,
        searchProperties: words.searchProperties, searchPropertiesPlaceholder: words.searchPropertiesPlaceholder, search: words.search,
      }} />
      <p className={styles.count} aria-live="polite">{words.showing.replace('{count}', count(result.total))}</p>

      {result.total === 0 ? (
        <p className={styles.empty}>
          {words.noProperties}{filtered && <> <NextLink href={action} className="link-arrow">{words.clearFilters}</NextLink></>}
        </p>
      ) : result.groups.map((group) => (
        <div key={group.region} className={styles.group}>
          <div className={styles.groupHead}>
            <h2 className={styles.region}>{group.region}</h2>
            <p className={styles.regionCount}>{count(group.total)}</p>
          </div>
          <ul className={styles.grid}>
            {group.properties.map((p) => (
              <li key={p.slug} className={styles.card}>
                <Media media={p.images?.[0]} lang={lang} className={styles.media} />
                <div className={styles.caption}>
                  <div>
                    <h3 className={styles.name}><NextLink href={localizeHref(propertyHref(p.slug), lang)}>{p.name}</NextLink></h3>
                    <p className={styles.place}>{[p.city, p.country].filter(Boolean).join(', ')}</p>
                  </div>
                  <ArrowUpRight className={styles.icon} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <Pagination page={result.page} pageCount={result.pageCount} href={(page) => href({ page })} lang={lang} />
    </section>
  );
}
