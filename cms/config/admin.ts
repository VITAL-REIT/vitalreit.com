import type { Core, UID } from '@strapi/strapi';

/**
 * Where each content type is shown on the website, for Strapi's Preview button.
 * Types with their own page use its address; types shown on a listing open that listing; Global and Key figures
 * (shown on every page) open the homepage. Partner etc. open the page that lists them.
 */
const OWN_PAGE: Partial<Record<UID.ContentType, { field: 'slug' | 'path'; path: (value: string) => string }>> = {
  'api::page.page': { field: 'path', path: (p) => p },
  'api::property.property': { field: 'slug', path: (s) => `/portfolio/${s}` },
  'api::news-event.news-event': { field: 'slug', path: (s) => `/investors/news-events/${s}` },
  'api::person.person': { field: 'slug', path: (s) => `/about/leadership-board/${s}` },
};
const LISTED_ON: Partial<Record<UID.ContentType, string>> = {
  'api::homepage.homepage': '/',
  'api::global.global': '/',
  'api::key-figure.key-figure': '/',
  'api::contact.contact': '/contact',
  'api::report-filing.report-filing': '/investors/reports-filings',
  'api::report-type.report-type': '/investors/reports-filings',
  'api::glossary-term.glossary-term': '/glossary',
  'api::leadership-group.leadership-group': '/about/leadership-board',
  'api::news-topic.news-topic': '/investors/news-events',
  'api::investor-event.investor-event': '/investors/unit-information',
  'api::partner.partner': '/portfolio',
};

async function previewPath(uid: UID.ContentType, documentId: string, locale: string | undefined, status: 'draft' | 'published') {
  let path = LISTED_ON[uid];
  const own = OWN_PAGE[uid];
  if (own) {
    const doc = await strapi.documents(uid as 'api::page.page').findOne({ documentId, locale, status, fields: [own.field as 'path'] });
    const value = (doc as Record<string, unknown> | null)?.[own.field];
    path = typeof value === 'string' && value ? own.path(value) : undefined;
  }
  if (!path) return null;
  // English addresses have no language prefix on the website; other languages start with theirs (/fr/…).
  return !locale || locale === 'en' ? path : `/${locale}${path === '/' ? '' : path}`;
}

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Admin => ({
  auth: {
    secret: env('ADMIN_JWT_SECRET')!,
  },
  apiToken: {
    salt: env('API_TOKEN_SALT')!,
  },
  transfer: {
    token: {
      salt: env('TRANSFER_TOKEN_SALT')!,
    },
  },
  secrets: {
    encryptionKey: env('ENCRYPTION_KEY')!,
  },
  flags: {
    nps: env.bool('FLAG_NPS', true),
    promoteEE: env.bool('FLAG_PROMOTE_EE', true),
    docLinks: env.bool('FLAG_DOC_LINKS', true),
  },
  // Strapi's Preview button opens the website's /api/preview route, which checks PREVIEW_SECRET and turns on
  // draft mode. Off until CLIENT_URL (the website's address) and PREVIEW_SECRET (same value as the website's) are set.
  preview: {
    enabled: Boolean(env('CLIENT_URL') && env('PREVIEW_SECRET')),
    config: {
      allowedOrigins: env('CLIENT_URL') ? [env('CLIENT_URL')!.replace(/\/+$/, '')] : [],
      async handler(uid, { documentId, locale, status }) {
        const state = status === 'published' ? 'published' : 'draft';
        const path = await previewPath(uid as UID.ContentType, documentId, locale, state);
        if (!path) return null;
        const params = new URLSearchParams({ url: path, secret: env('PREVIEW_SECRET')!, status: state });
        return `${env('CLIENT_URL')!.replace(/\/+$/, '')}/api/preview?${params}`;
      },
    },
  },
});

export default config;
