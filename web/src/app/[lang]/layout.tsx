import type { Metadata } from 'next';
import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { PreviewBanner } from '@/components/PreviewBanner';
import { getGlobal, getKeyFigures } from '@/lib/content';
import { ENABLED_LOCALES, isEnabledLocale, t } from '@/lib/i18n';

/** The site stays out of search engines until ALLOW_INDEXING=true is set for the live site (launch checklist). */
const indexingAllowed = () => process.env.ALLOW_INDEXING === 'true';

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  const global = isEnabledLocale(lang) ? await getGlobal(lang) : null;
  const siteName = global?.siteName ?? 'Vital Infrastructure';
  const metadata: Metadata = { title: { default: siteName, template: `%s | ${siteName}` } };
  // Set the key only when needed: keys set to undefined dropped all metadata in testing (see the homepage's page.tsx).
  if (!indexingAllowed()) metadata.robots = { index: false, follow: false };
  return metadata;
}

export function generateStaticParams() {
  return ENABLED_LOCALES.map((lang) => ({ lang }));
}

export default async function LangLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isEnabledLocale(lang)) notFound();
  const [global, keyFigures, draft] = await Promise.all([getGlobal(lang), getKeyFigures(lang), draftMode()]);
  return (
    <>
      {draft.isEnabled && <PreviewBanner words={{ previewing: t(lang).previewing, exitPreview: t(lang).exitPreview }} />}
      <Header global={global} lang={lang} />
      <main id="content">{children}</main>
      <Footer global={global} keyFigures={keyFigures} lang={lang} />
    </>
  );
}
