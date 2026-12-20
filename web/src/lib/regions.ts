/**
 * The region headings on Our Properties ("North America", "Europe"…), worked out from each property's country.
 * The order here is the order of the headings and of the Region / Country dropdown.
 * A new country in Strapi's Property type needs a line here, or its properties are listed under "Other".
 */
export const REGIONS: { name: string; countries: string[] }[] = [
  { name: 'North America', countries: ['Canada', 'United States'] },
  { name: 'South America', countries: ['Brazil'] },
  { name: 'Europe', countries: ['Netherlands', 'Germany'] },
  { name: 'Australasia', countries: ['Australia'] },
];

export const OTHER_REGION = 'Other';

export function regionOf(country: string): string {
  return REGIONS.find((r) => r.countries.includes(country))?.name ?? OTHER_REGION;
}

/** Where a region sits in the order above (unknown ones last). */
export function regionOrder(region: string): number {
  const i = REGIONS.findIndex((r) => r.name === region);
  return i === -1 ? REGIONS.length : i;
}
