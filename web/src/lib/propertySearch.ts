import { REGIONS, regionOf, regionOrder } from './regions';
import { slugify } from './text';
import type { PropertySummary } from './types';

/**
 * Our Properties' filters, search and pages (2.1 wireframe). The filters live in the URL
 * (?location=canada&province=Ontario&type=Inpatient+facility&q=ottawa&page=2) so a filtered list can be bookmarked or shared.
 * All properties are fetched once (about a hundred, cached) and filtered here, so the region totals and the
 * dropdowns always agree with the list.
 */
export const PAGE_SIZE = 24;

export type PropertyQuery = { location: string; province: string; type: string; q: string; page: number };
type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? '';

export function readQuery(params: SearchParams): PropertyQuery {
  const page = Number.parseInt(first(params.page), 10);
  return { location: first(params.location), province: first(params.province), type: first(params.type), q: first(params.q).slice(0, 100), page: page > 0 ? page : 1 };
}

/** Lowercase without accents, so "quebec" finds "Québec". */
const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const unique = (values: (string | null | undefined)[]) => [...new Set(values.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b));

export function searchProperties(all: PropertySummary[], query: PropertyQuery) {
  // Region / Country: each region with data, then its countries with data, indented under it.
  const locations = REGIONS.flatMap((region) => {
    const countries = region.countries.filter((c) => all.some((p) => p.country === c));
    if (!countries.length) return [];
    return [{ value: slugify(region.name), label: region.name, nested: false }, ...countries.map((c) => ({ value: slugify(c), label: c, nested: true }))];
  });

  // Values that aren't in the lists (an old link, a typo) are ignored rather than showing nothing.
  const location = locations.some((l) => l.value === query.location) ? query.location : '';
  const inLocation = location ? all.filter((p) => slugify(p.country) === location || slugify(regionOf(p.country)) === location) : all;
  const provinces = unique(inLocation.map((p) => p.region));
  const province = provinces.includes(query.province) ? query.province : '';
  const types = unique(all.map((p) => p.propertyType));
  const type = types.includes(query.type) ? query.type : '';
  const words = fold(query.q).split(/\s+/).filter(Boolean);

  const matches = inLocation
    .filter((p) => !province || p.region === province)
    .filter((p) => !type || p.propertyType === type)
    .filter((p) => {
      const text = fold([p.name, p.city, p.region, p.country, p.address].filter(Boolean).join(' '));
      return words.every((w) => text.includes(w));
    })
    .map((p) => ({ ...p, regionName: regionOf(p.country) }))
    .sort((a, b) => regionOrder(a.regionName) - regionOrder(b.regionName) || a.name.localeCompare(b.name));

  const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const page = Math.min(query.page, pageCount);
  const onPage = matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // This page's properties under their region headings; each heading counts the region's matches on every page.
  const groups: { region: string; total: number; properties: PropertySummary[] }[] = [];
  for (const p of onPage) {
    let group = groups.find((g) => g.region === p.regionName);
    if (!group) groups.push(group = { region: p.regionName, total: matches.filter((m) => m.regionName === p.regionName).length, properties: [] });
    group.properties.push(p);
  }

  return {
    total: matches.length, page, pageCount, groups,
    query: { location, province, type, q: query.q },
    options: { locations, provinces, types },
  };
}

/** The URL for a filtered list (empty filters left out), e.g. "?location=canada&page=2". */
export function queryString(query: Partial<PropertyQuery>): string {
  const params = new URLSearchParams();
  for (const key of ['location', 'province', 'type', 'q'] as const) if (query[key]) params.set(key, query[key]);
  if (query.page && query.page > 1) params.set('page', String(query.page));
  const text = params.toString();
  return text ? `?${text}` : '';
}
