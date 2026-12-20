/** The parts of Strapi's REST responses the site reads. Field names match cms/src/api and cms/src/components. */

export type Media = { url: string; alternativeText?: string | null; width?: number; height?: number };
export type Link = { label: string; url: string; openInNewTab?: boolean };
export type MenuItem = Link & { subLinks?: Link[] };
export type Card = { title: string; text?: string | null; link?: Link | null };
export type Stat = { value: string; label: string };
export type Chart = { title: string; segments: { label: string; percent: number | string }[] };
export type RegionFigures = { region: string; properties?: string; grossLeasableArea?: string; assetsUnderManagement?: string };
export type Seo = { metaTitle?: string | null; metaDescription?: string | null; noindex?: boolean } | null;

export type Global = {
  siteName: string;
  tagline?: string | null;
  copyright?: string | null;
  mainMenu: MenuItem[];
  footerNav: Link[];
  externalLinks: Link[];
  socialLinks: { platform: string; url: string }[];
  newsletter?: { heading?: string; text?: string; buttonLabel?: string; consent?: Blocks } | null;
  supportCards: Card[];
  supplementalSchedule?: Link | null;
  irContact?: {
    heading?: string; intro?: string; email?: string; phone?: string;
    person?: { name: string; title?: string; photo?: Media | null } | null;
  } | null;
};

export type KeyFigures = {
  assetsUnderManagement?: Stat | null;
  propertyCount?: Stat | null;
  grossLeasableArea?: Stat | null;
  regionalSpread?: Chart | null;
  assetMix?: Chart | null;
  regions: RegionFigures[];
  figuresNote?: string | null;
};

export type PropertySummary = {
  slug: string; name: string; city: string; country: string; images?: Media[] | null;
  region?: string | null; propertyType?: string | null; address?: string | null;
};
export type Property = PropertySummary & {
  grossLeasableArea?: number | null; description?: Blocks | null; overviewImage?: Media | null;
  locationDetails: { id: number; label: string; value: string }[]; supplementalSchedule?: Link | null; seo?: Seo;
};
export type NewsSummary = { documentId: string; slug: string; title: string; date: string; type: string; topics?: { name: string }[] };
export type ArticleBlock =
  | { __component: 'article.text'; id: number; body: Blocks }
  | { __component: 'article.media'; id: number; file?: (Media & { mime?: string }) | null; videoUrl?: string | null; caption?: string | null }
  | { __component: 'article.quote'; id: number; quote: string; attribution?: string | null }
  | { __component: 'article.callout'; id: number; heading?: string | null; text: string };
export type NewsArticle = Omit<NewsSummary, 'topics'> & {
  summary?: string | null; heroImage?: Media | null; body: ArticleBlock[]; topics: { documentId: string; name: string }[];
  attachments?: (Media & { name: string; ext?: string; size?: number })[] | null; seo?: Seo;
};

/** Strapi "blocks" rich text: paragraphs, headings, lists, quotes, code and images, with inline text and links. */
export type InlineNode =
  | { type: 'text'; text: string; bold?: boolean; italic?: boolean; underline?: boolean; strikethrough?: boolean; code?: boolean }
  | { type: 'link'; url: string; children: InlineNode[] };
export type ListItem = { type: 'list-item'; children: InlineNode[] };
export type Block =
  | { type: 'paragraph' | 'quote'; children: InlineNode[] }
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; children: InlineNode[] }
  | { type: 'list'; format: 'ordered' | 'unordered'; children: (ListItem | Extract<Block, { type: 'list' }>)[] }
  | { type: 'code'; children: InlineNode[] }
  | { type: 'image'; image: Media };
export type Blocks = Block[];

export type Download = { label: string; file?: (Media & { ext?: string; size?: number }) | null; url?: string | null };
export type Partner = { documentId: string; name: string; website?: string | null; logo?: Media | null };
export type InvestorEvent = {
  documentId: string; title: string; start: string; end?: string | null; description?: string | null;
  webcastUrl?: string | null; resultsYear?: number | null; resultsQuarter?: string | null;
};
export type ReportFiling = {
  documentId: string; title: string; year: number; period: string; date: string;
  file?: (Media & { ext?: string; size?: number }) | null; externalUrl?: string | null; reportType?: { documentId: string } | null;
};
export type Table = { title: string; rows: { label: string; value: string }[]; download?: Download | null };

export type Section =
  | { __component: 'sections.hero'; id: number; heading: string; intro?: string; image?: Media | null; link?: Link | null; quickLinks: Card[] }
  | { __component: 'sections.key-figures'; id: number; heading?: string; intro?: string; showAssetsUnderManagement: boolean; showPropertyCount: boolean;
      showGrossLeasableArea: boolean; showRegionalSpread: boolean; showAssetMix: boolean; showRegions: boolean }
  | { __component: 'sections.featured'; id: number; heading?: string; intro?: string; link?: Link | null; layout: 'Rows' | 'Carousel';
      source: 'Chosen items' | 'Properties in development';
      items: { id: number; title?: string; subtitle?: string; text?: string; image?: Media | null; link?: Link | null; property?: PropertySummary | null }[] }
  | { __component: 'sections.latest-news'; id: number; heading?: string; link?: Link | null; count: number }
  | { __component: 'sections.site-block'; id: number; block: 'Investor Relations contact' | 'Leasing and tenant support' }
  | { __component: 'sections.card-grid'; id: number; heading?: string; intro?: string; link?: Link | null;
      layout: 'Cards' | 'Columns beside heading' | 'List'; cards: Card[] }
  | { __component: 'sections.media-list'; id: number; heading?: string; intro?: string; link?: Link | null; image?: Media | null; items: Card[] }
  | { __component: 'sections.downloads'; id: number; heading?: string; intro?: string;
      highlight?: { title: string; text?: string; file?: Download['file']; url?: string | null; otherEditions: Download[] } | null;
      groups: { id: number; title?: string; items: Download[] }[] }
  | { __component: 'sections.faq'; id: number; heading?: string; items: { id: number; question: string; answer: Blocks }[] }
  | { __component: 'sections.cta'; id: number; heading: string; text?: string; link?: Link | null; style: 'Plain' | 'Boxed' }
  | { __component: 'sections.logo-wall'; id: number; heading?: string; intro?: string; partners: Partner[] }
  | { __component: 'sections.rich-text'; id: number; body: Blocks }
  | { __component: 'sections.contact-form'; id: number; heading?: string; intro?: string; image?: Media | null; buttonLabel?: string; successMessage?: string }
  | { __component: 'sections.map'; id: number; heading?: string; address?: string; phone?: string; latitude: number; longitude: number; zoom?: number }
  | { __component: 'sections.investor-events'; id: number; heading?: string; intro?: string; display: 'Calendar' | 'Webcasts'; count: number }
  | { __component: 'sections.latest-results'; id: number; heading?: string; link?: Link | null;
      rows: { id: number; label: string; isWebcast?: boolean; reportType?: { documentId: string; name: string } | null }[] }
  | { __component: 'sections.tables'; id: number; heading?: string; body?: Blocks | null; tables: Table[]; moreLabel?: string; card?: Card | null }
  | { __component: 'sections.analysts'; id: number; heading?: string; intro?: string;
      analysts: { id: number; firm: string; analyst?: string; logo?: Media | null; url?: string }[] };

export type SectionOf<C extends Section['__component']> = Extract<Section, { __component: C }>;

export type Homepage = { title: string; sections: Section[]; seo?: Seo };
export type Contact = { title: string; intro?: string | null; sections: Section[]; seo?: Seo };

export type PersonSummary = { slug: string; name: string; title?: string | null; photo?: Media | null };
export type LeadershipGroup = { documentId: string; name: string; order: number; members: PersonSummary[] };
export type Person = PersonSummary & { bio?: Blocks | null; linkedinUrl?: string | null; seo?: Seo; leadershipGroups: LeadershipGroup[] };
export type GlossaryTerm = { documentId: string; term: string; definition: Blocks };

export type PageTemplate = 'Sections' | 'Leadership' | 'Property search' | 'News listing' | 'Reports and filings' | 'Glossary' | 'Legal' | 'Search results';
export type Page = {
  documentId: string; title: string; path: string; template: PageTemplate; intro?: string | null; lastUpdated?: string | null;
  sections: Section[]; seo?: Seo;
};
