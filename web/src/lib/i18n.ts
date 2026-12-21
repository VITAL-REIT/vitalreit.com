import { cacheLife } from 'next/cache';

/**
 * Languages. English is served without a prefix (/about), other languages with one (/fr/about).
 * To switch French on: add 'fr' to ENABLED_LOCALES here and PREFIXED_LOCALES in src/proxy.ts, add the French locale
 * in Strapi, and give French pages <html lang="fr"> (the root layout in src/app/layout.tsx uses DEFAULT_LOCALE).
 */
export const DEFAULT_LOCALE = 'en';
export const ALL_LOCALES = ['en', 'fr'] as const;
export const ENABLED_LOCALES: readonly Locale[] = ['en'];

export type Locale = (typeof ALL_LOCALES)[number];

export const isEnabledLocale = (value: string): value is Locale => (ENABLED_LOCALES as readonly string[]).includes(value);

/** Adds the language prefix to an internal path: ("/about", "fr") → "/fr/about". External URLs are returned as they are. */
export function localizeHref(href: string, lang: Locale): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  if (lang === DEFAULT_LOCALE) return href;
  return href === '/' ? `/${lang}` : `/${lang}${href}`;
}

const DATE_LOCALES: Record<Locale, string> = { en: 'en-US', fr: 'fr-CA' };

/** Formats a Strapi date ("2026-10-15") the way the wireframes show it (10/15/2026). */
export function formatDate(value: string, lang: Locale): string {
  return new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString(DATE_LOCALES[lang], {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC',
  });
}

/** Event times are shown in Vital's head-office time zone. */
export const SITE_TIME_ZONE = 'America/Toronto';

/** "October 14, 2026" (a date-only value is read as that calendar day; a date-time in the head-office time zone). */
export function formatLongDate(value: string, lang: Locale, parts: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' }): string {
  const dateOnly = value.length === 10;
  return new Date(dateOnly ? `${value}T00:00:00Z` : value).toLocaleDateString(DATE_LOCALES[lang], {
    ...parts, timeZone: dateOnly ? 'UTC' : SITE_TIME_ZONE,
  });
}

/** "June 3 – 4, 2026" for an event over several days, otherwise "June 3, 2026". */
export function formatDateRange(start: string, end: string | null | undefined, lang: Locale): string {
  const format = new Intl.DateTimeFormat(DATE_LOCALES[lang], { year: 'numeric', month: 'long', day: 'numeric', timeZone: SITE_TIME_ZONE });
  return end && end > start ? format.formatRange(new Date(start), new Date(end)) : format.format(new Date(start));
}

/** Words the site shows that don't come from Strapi. */
const DICTIONARY = {
  en: { skipToContent: 'Skip to content', menu: 'Main menu', openMenu: 'Open menu', closeMenu: 'Close menu', search: 'Search', back: 'Back', sectionMenu: '{section} pages',
    previous: 'Previous', next: 'Next', footerMenu: 'Legal', social: 'Social media', language: 'Language',
    emailPlaceholder: 'Enter your email', signupComing: 'Sign-up opens soon.', notFoundTitle: 'Page not found',
    notFoundText: 'The page you were looking for doesn’t exist or has moved.', home: 'Go to the homepage', noNews: 'No news yet.',
    imagePlaceholder: 'Image to come', currentAsOf: 'Current as of', results: 'Results', download: 'Download', otherEditions: 'Other language editions', showMore: 'Show more', viewProperty: 'View property details',
    addToCalendar: 'Add to calendar', joinWebcast: 'Join webcast', listenToWebcast: 'Listen to webcast', watchWebcast: 'Watch webcast',
    pastEvents: 'View past events', noEvents: 'No events scheduled yet.', firstName: 'First name', lastName: 'Last name',
    company: 'Company', email: 'Email', phone: 'Phone number', message: 'Message', required: 'required', sendMessage: 'Send message',
    formComing: 'The contact form opens soon. In the meantime, please use the contact details on this page.',
    mapPlaceholder: 'Map to come', openMap: 'Open in Google Maps', properties: 'Properties', grossLeasableArea: 'Gross leasable area',
    assetsUnderManagement: 'AUM', closeProfile: 'Close profile', emailInvestorRelations: 'Email Investor Relations', call: 'Call', linkedinProfile: 'LinkedIn profile',
    filterBy: 'Filter by', allLocations: 'Region / Country', allProvinces: 'State / Territory / Province', allTypes: 'Property type',
    searchProperties: 'Search properties', searchPropertiesPlaceholder: 'Search by name or location', showing: 'Showing {count}',
    oneProperty: '1 property', manyProperties: '{count} properties', noProperties: 'No properties match these filters.', clearFilters: 'Clear filters',
    pages: 'Pages', pageNumber: 'Page {page}', backToProperties: 'Back to properties', propertyOverview: 'Property Overview',
    locationConnectivity: 'Location & Connectivity', squareFeet: 'SQ FT', photos: 'Photos of {name}', showPhoto: 'Show photo {n} of {count}',
    searchNews: 'Search news', searchNewsPlaceholder: 'Search by topic or keyword', searchNewsHint: 'Try “distributions,” “financial results” or “Australia.”',
    contentType: 'Content type', allUpdates: 'All updates', pressRelease: 'Press release', companyUpdate: 'Company update',
    noNewsMatch: 'No news matches this search.',
    share: 'Share', copyLink: 'Copy link', linkCopied: 'Link copied', shareOn: 'Share on {platform}', relatedNews: 'Related news', readAllNews: 'Read all news',
    attachments: 'Attachments', video: 'Video', watchVideo: 'Watch the video',
    document: 'Document', quarterly: 'Quarterly', annual: 'Annual', tbc: 'TBC', reportsTable: 'Financial documents by year', notYetAvailable: 'not yet available',
    browseByYear: 'Browse documents by year', documentsFor: 'Documents for {year}', noReports: 'No documents yet.',
    searchSite: 'Search the site', resultsFor: '{count} results for “{q}”', oneResultFor: '1 result for “{q}”', noResults: 'No results for “{q}”. Try fewer or different words.',
    previewing: 'Draft preview: you’re seeing unpublished changes.', exitPreview: 'Exit preview',
    searchTabs: 'Filter results', tabAll: 'All', tabProperties: 'Properties', tabNews: 'News', kindPage: 'Page', kindProperty: 'Property', kindNews: 'News', kindDocument: 'Document',
    templateComing: 'This page’s data (the “{template}” template) is built in a later phase.' },
  fr: { skipToContent: 'Passer au contenu', menu: 'Menu principal', openMenu: 'Ouvrir le menu', closeMenu: 'Fermer le menu', search: 'Recherche', back: 'Retour', sectionMenu: 'Pages : {section}',
    previous: 'Précédent', next: 'Suivant', footerMenu: 'Mentions légales', social: 'Réseaux sociaux', language: 'Langue',
    emailPlaceholder: 'Votre courriel', signupComing: 'Inscription bientôt disponible.', notFoundTitle: 'Page introuvable',
    notFoundText: 'La page demandée n’existe pas ou a été déplacée.', home: 'Aller à l’accueil', noNews: 'Aucune nouvelle pour le moment.',
    imagePlaceholder: 'Image à venir', currentAsOf: 'En vigueur au', results: 'Résultats', download: 'Télécharger', otherEditions: 'Autres langues', showMore: 'Afficher plus', viewProperty: 'Voir l’immeuble',
    addToCalendar: 'Ajouter au calendrier', joinWebcast: 'Rejoindre la webdiffusion', listenToWebcast: 'Écouter la webdiffusion',
    watchWebcast: 'Voir la webdiffusion', pastEvents: 'Voir les événements passés', noEvents: 'Aucun événement prévu pour le moment.',
    firstName: 'Prénom', lastName: 'Nom', company: 'Entreprise', email: 'Courriel', phone: 'Téléphone', message: 'Message',
    required: 'obligatoire', sendMessage: 'Envoyer le message',
    formComing: 'Le formulaire de contact sera bientôt disponible. D’ici là, veuillez utiliser les coordonnées de cette page.',
    mapPlaceholder: 'Carte à venir', openMap: 'Ouvrir dans Google Maps', properties: 'Immeubles', grossLeasableArea: 'Superficie locative brute',
    assetsUnderManagement: 'ASG', closeProfile: 'Fermer le profil', emailInvestorRelations: 'Écrire aux Relations avec les investisseurs', call: 'Appeler', linkedinProfile: 'Profil LinkedIn',
    filterBy: 'Filtrer par', allLocations: 'Région / Pays', allProvinces: 'État / Territoire / Province', allTypes: 'Type d’immeuble',
    searchProperties: 'Rechercher un immeuble', searchPropertiesPlaceholder: 'Rechercher par nom ou lieu', showing: '{count} affichés',
    oneProperty: '1 immeuble', manyProperties: '{count} immeubles', noProperties: 'Aucun immeuble ne correspond à ces filtres.', clearFilters: 'Effacer les filtres',
    pages: 'Pages', pageNumber: 'Page {page}', backToProperties: 'Retour aux immeubles', propertyOverview: 'Aperçu de l’immeuble',
    locationConnectivity: 'Emplacement et accès', squareFeet: 'PI²', photos: 'Photos : {name}', showPhoto: 'Afficher la photo {n} sur {count}',
    searchNews: 'Rechercher des nouvelles', searchNewsPlaceholder: 'Rechercher par sujet ou mot-clé', searchNewsHint: 'Essayez « distributions », « résultats financiers » ou « Australie ».',
    contentType: 'Type de contenu', allUpdates: 'Toutes les nouvelles', pressRelease: 'Communiqué de presse', companyUpdate: 'Mise à jour de la société',
    noNewsMatch: 'Aucune nouvelle ne correspond à cette recherche.',
    share: 'Partager', copyLink: 'Copier le lien', linkCopied: 'Lien copié', shareOn: 'Partager sur {platform}', relatedNews: 'Nouvelles connexes', readAllNews: 'Toutes les nouvelles',
    attachments: 'Pièces jointes', video: 'Vidéo', watchVideo: 'Voir la vidéo',
    document: 'Document', quarterly: 'Trimestriel', annual: 'Annuel', tbc: 'À venir', reportsTable: 'Documents financiers par année', notYetAvailable: 'pas encore disponible',
    browseByYear: 'Parcourir les documents par année', documentsFor: 'Documents de {year}', noReports: 'Aucun document pour le moment.',
    searchSite: 'Rechercher sur le site', resultsFor: '{count} résultats pour « {q} »', oneResultFor: '1 résultat pour « {q} »', noResults: 'Aucun résultat pour « {q} ». Essayez moins de mots ou d’autres mots.',
    previewing: 'Aperçu du brouillon : vous voyez des modifications non publiées.', exitPreview: 'Quitter l’aperçu',
    searchTabs: 'Filtrer les résultats', tabAll: 'Tout', tabProperties: 'Immeubles', tabNews: 'Nouvelles', kindPage: 'Page', kindProperty: 'Immeuble', kindNews: 'Nouvelle', kindDocument: 'Document',
    templateComing: 'Les données de cette page (modèle « {template} ») arrivent dans une phase ultérieure.' },
} satisfies Record<Locale, Record<string, string>>;

export const t = (lang: Locale) => DICTIONARY[lang];

/** The current year, for the copyright line. Cached for a day so pages can still be prerendered. */
export async function currentYear(): Promise<number> {
  'use cache';
  cacheLife('days');
  return new Date().getFullYear();
}

/** "© 2026 Vital Infrastructure…", or the year placed wherever the text says {year}. */
export function copyrightLine(text: string, year: number): string {
  return text.includes('{year}') ? `© ${text.replace('{year}', String(year))}` : `© ${year} ${text}`;
}
