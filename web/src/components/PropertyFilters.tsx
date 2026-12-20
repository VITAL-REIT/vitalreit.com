'use client';

import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { queryString, type PropertyQuery } from '@/lib/propertySearch';
import { ChevronDown, Search } from './Icons';
import styles from './PropertyFilters.module.css';

type Options = { locations: { value: string; label: string; nested: boolean }[]; provinces: string[]; types: string[] };
type Words = { filterBy: string; allLocations: string; allProvinces: string; allTypes: string; searchProperties: string; searchPropertiesPlaceholder: string; search: string };

/**
 * Our Properties' dropdowns and search box. A plain GET form, so it works without JavaScript
 * (the search button submits it). With JavaScript a dropdown applies as soon as it changes,
 * and empty filters are left out of the URL.
 */
export function PropertyFilters({ action, query, options, words }: { action: string; query: Omit<PropertyQuery, 'page'>; options: Options; words: Words }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);

  const apply = (changes: Partial<PropertyQuery> = {}) => {
    const data = new FormData(form.current!);
    const value = (key: string) => String(data.get(key) ?? '').trim();
    const next = { location: value('location'), province: value('province'), type: value('type'), q: value('q'), ...changes };
    router.push(`${action}${queryString(next)}`, { scroll: false });
  };

  return (
    <form ref={form} action={action} method="get" className={styles.form} onSubmit={(e) => { e.preventDefault(); apply(); }}>
      <fieldset className={styles.filters}>
        <legend className={styles.label}>{words.filterBy}</legend>
        <div className={styles.selects}>
          {/* A new region or country may not have the chosen province, so changing it clears the province. */}
          <Select name="location" label={words.allLocations} value={query.location} onChange={(location) => apply({ location, province: '' })}>
            {options.locations.map((l) => <option key={l.value} value={l.value}>{l.nested ? `   ${l.label}` : l.label}</option>)}
          </Select>
          <Select name="province" label={words.allProvinces} value={query.province} onChange={(province) => apply({ province })}>
            {options.provinces.map((p) => <option key={p} value={p}>{p}</option>)}
          </Select>
          <Select name="type" label={words.allTypes} value={query.type} onChange={(type) => apply({ type })}>
            {options.types.map((p) => <option key={p} value={p}>{p}</option>)}
          </Select>
        </div>
      </fieldset>
      <div className={styles.search}>
        <label htmlFor="property-search" className={styles.label}>{words.searchProperties}</label>
        <div className={styles.searchBox}>
          <input id="property-search" key={query.q} type="search" name="q" defaultValue={query.q} placeholder={words.searchPropertiesPlaceholder} className={styles.input} maxLength={100} />
          <button type="submit" className={styles.searchButton}><Search /><span className="visually-hidden">{words.search}</span></button>
        </div>
      </div>
    </form>
  );
}

/** A dropdown whose first choice ("Region / Country") means "any" and doubles as its label. */
function Select({ name, label, value, onChange, children }: { name: string; label: string; value: string; onChange: (value: string) => void; children: React.ReactNode }) {
  return (
    <div className={styles.selectWrap}>
      <select name={name} aria-label={label} defaultValue={value} key={value} className={styles.select} onChange={(e) => onChange(e.target.value)}>
        <option value="">{label}</option>
        {children}
      </select>
      <ChevronDown className={styles.chevron} />
    </div>
  );
}
