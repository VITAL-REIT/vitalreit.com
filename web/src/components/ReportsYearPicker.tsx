'use client';

import { Children, useState, useSyncExternalStore } from 'react';
import { ChevronDown } from './Icons';
import styles from './ReportsTable.module.css';

const noSubscribe = () => () => {};

/**
 * The phone version of Reports & Filings: "Browse documents by year" and the chosen year's list (one child per year,
 * in the order of `years`). Without JavaScript every year is listed in turn, each under its heading.
 */
export function ReportsYearPicker({ years, words, children }: { years: number[]; words: { browseByYear: string; documentsFor: string }; children: React.ReactNode }) {
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [year, setYear] = useState(years[0]);
  const panels = Children.toArray(children);
  const heading = (y: number) => words.documentsFor.replace('{year}', String(y));

  return (
    <div className={styles.mobile}>
      {ready && (
        <label className={styles.pickerLabel}>
          {words.browseByYear}
          <span className={styles.selectWrap}>
            <select className={styles.select} value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <ChevronDown className={styles.chevron} />
          </span>
        </label>
      )}
      {years.map((y, i) => (!ready || y === year) && (
        <div key={y}>
          <h2 className={styles.yearHeading} aria-live={ready ? 'polite' : undefined}>{heading(y)}</h2>
          {panels[i]}
        </div>
      ))}
    </div>
  );
}
