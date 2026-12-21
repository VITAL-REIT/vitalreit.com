import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { GlossaryList } from '@/components/GlossaryList';
import { LeadershipGroups } from '@/components/LeadershipGroups';
import { NewsArticle } from '@/components/NewsArticle';
import { NewsSearch } from '@/components/NewsSearch';
import { PageHeader } from '@/components/PageHeader';
import { PROPERTIES_PATH, PropertyDetail } from '@/components/PropertyDetail';
import { PropertySearch } from '@/components/PropertySearch';
import { ReportsTable } from '@/components/ReportsTable';
import { Sections } from '@/components/sections/Sections';
import { SiteSearch } from '@/components/SiteSearch';
import { SubNav } from '@/components/SubNav';
import { getAllProperties, getGlobal, getGlossaryTerms, getLeadershipGroups, getNewsArticle, getNewsSlugs, getPageByPath, getPagePaths, getProperty } from '@/lib/content';
import { isEnabledLocale, t, type Locale } from '@/lib/i18n';
import { NEWS_PATH } from '@/lib/newsSearch';
import type { NewsArticle as Article, Page, Property } from '@/lib/types';
import styles from './page.module.css';

/**
 * Every page made in Strapi's Page type, at its path (/about, /investors/governance…).
 * The page's template decides the layout: Sections pages show their sections; Legal pages a centred text column.
 * Leadership adds the leadership groups, Glossary the terms, Property search the properties, News listing the news, Reports and filings the documents table,
 * Search results the site search.
 *
 * Properties' own pages are here too, at /portfolio/<slug>: a path with no Page under /portfolio/ is looked up as a property.
 * So are news articles, at /investors/news-events/<slug>.
 */

// Paths are lowercase words joined by hyphens (the same rule Strapi enforces), so anything else is a 404 without asking Strapi.
const SEGMENT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Templates whose own data is shown; the rest get a note in development. */
const BUILT: Page['template'][] = ['Sections', 'Legal', 'Leadership', 'Glossary', 'Property search', 'News listing', 'Reports and filings', 'Search results'];

type Found = { lang: Locale; path: string } & (
  | { page: Page; property?: never; article?: never }
  | { property: Property; page?: never; article?: never }
  | { article: Article; page?: never; property?: never });

const NEWS_SEGMENTS = NEWS_PATH.slice(1).split('/');

async function load(params: Promise<{ lang: string; path: string[] }>): Promise<Found | null> {
  const { lang, path } = await params;
  if (!isEnabledLocale(lang) || !path.every((s) => SEGMENT.test(s))) return null;
  const pagePath = `/${path.join('/')}`;
  const page = await getPageByPath(lang, pagePath);
  if (page) return { lang, page, path: pagePath };
  if (path.length === 2 && path[0] === 'portfolio') {
    const property = await getProperty(lang, path[1]);
    return property ? { lang, property, path: pagePath } : null;
  }
  if (path.length === NEWS_SEGMENTS.length + 1 && NEWS_SEGMENTS.every((s, i) => path[i] === s)) {
    const article = await getNewsArticle(lang, path[path.length - 1]);
    return article ? { lang, article, path: pagePath } : null;
  }
  return null;
}

export async function generateStaticParams({ params }: { params: { lang: string } }) {
  if (!isEnabledLocale(params.lang)) return [{ path: ['about'] }];
  const [paths, properties, news] = await Promise.all([getPagePaths(params.lang), getAllProperties(params.lang), getNewsSlugs(params.lang)]);
  const all = [...paths.map((p) => p.slice(1).split('/')), ...properties.map((p) => ['portfolio', p.slug]), ...news.map((slug) => [...NEWS_SEGMENTS, slug])];
  // Next needs at least one path to build ahead of time; pages added later are built on their first visit.
  return all.length ? all.map((path) => ({ path })) : [{ path: ['about'] }];
}

export async function generateMetadata({ params }: PageProps<'/[lang]/[...path]'>): Promise<Metadata> {
  const found = await load(params);
  if (!found) return {};
  if (found.property) {
    const { property } = found;
    const metadata: Metadata = { title: property.seo?.metaTitle || property.name };
    const description = property.seo?.metaDescription || [property.propertyType, property.city, property.country].filter(Boolean).join(', ');
    if (description) metadata.description = description;
    if (property.seo?.noindex) metadata.robots = { index: false };
    return metadata;
  }
  if (found.article) {
    const { article } = found;
    const metadata: Metadata = { title: article.seo?.metaTitle || article.title };
    const description = article.seo?.metaDescription || article.summary;
    if (description) metadata.description = description;
    if (article.seo?.noindex) metadata.robots = { index: false };
    return metadata;
  }
  const { page } = found;
  // Only set keys that have a value (see the homepage's page.tsx).
  const metadata: Metadata = { title: page.seo?.metaTitle || page.title };
  const description = page.seo?.metaDescription || page.intro;
  if (description) metadata.description = description;
  // Search results pages stay out of search engines, as is usual for site search.
  if (page.seo?.noindex || page.template === 'Search results') metadata.robots = { index: false };
  return metadata;
}

export default async function StrapiPage({ params, searchParams }: PageProps<'/[lang]/[...path]'>) {
  const found = await load(params);
  if (!found) notFound();
  const { lang, path } = found;
  const global = await getGlobal(lang);

  if (found.property) {
    return (
      <>
        {/* Marks "Our Properties" as the section in the sub-menu bar. */}
        <SubNav menu={global?.mainMenu ?? []} path={`${PROPERTIES_PATH}/${found.property.slug}`} lang={lang} />
        <PropertyDetail property={found.property} global={global} lang={lang} />
      </>
    );
  }

  if (found.article) {
    return (
      <>
        {/* Marks "News & events" as the section in the sub-menu bar. */}
        <SubNav menu={global?.mainMenu ?? []} path={path} lang={lang} />
        <NewsArticle article={found.article} lang={lang} />
      </>
    );
  }

  const { page } = found;
  const sections = page.sections ?? [];
  const subNav = <SubNav menu={global?.mainMenu ?? []} path={path} lang={lang} />;

  if (page.template === 'Legal') {
    return (
      <>
        {subNav}
        <div className={styles.legal}>
          <PageHeader title={page.title} intro={page.intro} lastUpdated={page.lastUpdated} centred lang={lang} />
          <Sections sections={sections} lang={lang} startsPage={false} />
        </div>
      </>
    );
  }

  // A page that starts with a Hero uses it as its heading; otherwise the page's title and intro.
  const startsWithHero = sections[0]?.__component === 'sections.hero';
  const [groups, terms] = await Promise.all([
    page.template === 'Leadership' ? getLeadershipGroups(lang) : [],
    page.template === 'Glossary' ? getGlossaryTerms(lang) : [],
  ]);
  return (
    <>
      {subNav}
      {!startsWithHero && <PageHeader title={page.title} intro={page.intro} split={page.template === 'Glossary' || page.template === 'Search results'} lang={lang} />}
      {page.template === 'Leadership' && <LeadershipGroups groups={groups} lang={lang} />}
      {page.template === 'Glossary' && <GlossaryList terms={terms} lang={lang} />}
      {page.template === 'Reports and filings' && <ReportsTable lang={lang} />}
      {/* The list depends on the URL's filters, so it is rendered per request; the rest of the page is prebuilt. */}
      {page.template === 'Property search' && (
        <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
          <PropertySearch searchParams={searchParams} path={path} lang={lang} />
        </Suspense>
      )}
      {page.template === 'News listing' && (
        <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
          <NewsSearch searchParams={searchParams} path={path} lang={lang} />
        </Suspense>
      )}
      {page.template === 'Search results' && (
        <Suspense fallback={<div style={{ minHeight: '60vh' }} />}>
          <SiteSearch searchParams={searchParams} path={path} lang={lang} />
        </Suspense>
      )}
      {!BUILT.includes(page.template) && process.env.NODE_ENV === 'development' && (
        <p className="section container"><em>{t(lang).templateComing.replace('{template}', page.template)}</em></p>
      )}
      <Sections sections={sections} lang={lang} startsPage={startsWithHero} />
    </>
  );
}
