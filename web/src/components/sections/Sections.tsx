import type { Locale } from '@/lib/i18n';
import { slugify } from '@/lib/text';
import type { Section } from '@/lib/types';
import { Analysts } from './Analysts';
import { CardGrid } from './CardGrid';
import { ContactForm } from './ContactForm';
import { Cta } from './Cta';
import { Downloads } from './Downloads';
import { Faq } from './Faq';
import { Featured } from './Featured';
import { Hero } from './Hero';
import { InvestorEvents } from './InvestorEvents';
import { KeyFiguresSection } from './KeyFiguresSection';
import { LatestNews } from './LatestNews';
import { LatestResults } from './LatestResults';
import { LogoWall } from './LogoWall';
import { MapSection } from './MapSection';
import { MediaList } from './MediaList';
import { RichTextSection } from './RichTextSection';
import { SiteBlock } from './SiteBlock';
import { Tables } from './Tables';

function renderSection(section: Section, lang: Locale, id: string | undefined, first: boolean) {
  const key = `${section.__component}-${section.id}`;
  const props = { lang, id };
  switch (section.__component) {
    case 'sections.hero': return <Hero key={key} {...props} section={section} headingLevel={first ? 1 : 2} />;
    case 'sections.key-figures': return <KeyFiguresSection key={key} {...props} section={section} />;
    case 'sections.featured': return <Featured key={key} {...props} section={section} />;
    case 'sections.latest-news': return <LatestNews key={key} {...props} section={section} />;
    case 'sections.site-block': return <SiteBlock key={key} {...props} section={section} />;
    case 'sections.card-grid': return <CardGrid key={key} {...props} section={section} />;
    case 'sections.media-list': return <MediaList key={key} {...props} section={section} />;
    case 'sections.downloads': return <Downloads key={key} {...props} section={section} />;
    case 'sections.faq': return <Faq key={key} {...props} section={section} />;
    case 'sections.cta': return <Cta key={key} {...props} section={section} />;
    case 'sections.logo-wall': return <LogoWall key={key} {...props} section={section} />;
    case 'sections.rich-text': return <RichTextSection key={key} {...props} section={section} />;
    case 'sections.contact-form': return <ContactForm key={key} {...props} section={section} headingLevel={first ? 1 : 2} />;
    case 'sections.map': return <MapSection key={key} {...props} section={section} />;
    case 'sections.investor-events': return <InvestorEvents key={key} {...props} section={section} />;
    case 'sections.latest-results': return <LatestResults key={key} {...props} section={section} />;
    case 'sections.tables': return <Tables key={key} {...props} section={section} />;
    case 'sections.analysts': return <Analysts key={key} {...props} section={section} />;
    default: return null; // a section type added in Strapi but not on the website yet
  }
}

/**
 * Short sections that sit side by side when two come in a row, as in the Investors wireframe
 * ("Why invest in Vital" beside "Investment overview", "Latest news" beside "Q3 2026 Results").
 */
function isHalfWidth(s: Section): boolean {
  switch (s.__component) {
    case 'sections.latest-news':
    case 'sections.latest-results': return true;
    case 'sections.card-grid': return s.layout === 'List';
    case 'sections.key-figures': return !s.showAssetsUnderManagement && !s.showPropertyCount && !s.showGrossLeasableArea && !s.showRegions;
    default: return false;
  }
}

/** Each section's anchor from its heading ("Tax information" → "tax-information", repeats get "-2"), or undefined. Search links use these too. */
export function sectionAnchors(sections: Section[]): (string | undefined)[] {
  const used = new Set<string>();
  return sections.map((s) => {
    const heading = 'heading' in s ? s.heading : undefined;
    const base = heading ? slugify(heading) : '';
    if (!base) return undefined;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return id;
  });
}

/**
 * Renders a page's sections in the order set in Strapi. Each section type maps to one component.
 * Sections with a heading get an anchor from it ("Tax information" → #tax-information), so links can jump to them.
 */
export function Sections({ sections, lang, startsPage = true }: { sections: Section[]; lang: Locale; startsPage?: boolean }) {
  const list = sectionAnchors(sections);
  const ids = new Map(sections.map((s, i) => [s, list[i]]));
  const anchor = (s: Section) => ids.get(s);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    const next = sections[i + 1];
    if (next && isHalfWidth(s) && isHalfWidth(next)) {
      out.push(
        <div key={`pair-${s.id}-${next.id}`} className="section section-pair">
          {renderSection(s, lang, anchor(s), false)}
          {renderSection(next, lang, anchor(next), false)}
        </div>,
      );
      i++;
    } else {
      out.push(renderSection(s, lang, anchor(s), startsPage && i === 0));
    }
  }
  return out;
}
