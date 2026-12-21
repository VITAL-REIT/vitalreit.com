import { getReportsTable } from '@/lib/content';
import { t, type Locale } from '@/lib/i18n';
import { QUARTERS, type ReportDoc, type ReportRow } from '@/lib/reports';
import { ReportsYearPicker } from './ReportsYearPicker';
import styles from './ReportsTable.module.css';

type Words = ReturnType<typeof t>;

/**
 * Reports & Filings (3.1 wireframe and its responsive version). On desktop, the full table: report types down the side,
 * years across, the Document column pinned while the years scroll sideways if they don't fit. On phones, a year
 * dropdown and that year's documents in one column.
 */
export async function ReportsTable({ lang }: { lang: Locale }) {
  const words = t(lang);
  const { years, rows } = await getReportsTable(lang);
  if (!years.length) return <p className={`container ${styles.empty}`}>{words.noReports}</p>;

  return (
    <section className={`container ${styles.reports}`}>
      <div className={styles.scroller} tabIndex={0} role="region" aria-label={words.reportsTable}>
        <table className={styles.table}>
          <caption className="visually-hidden">{words.reportsTable}</caption>
          <thead>
            <tr>
              <th scope="col" className={styles.docHead}>{words.document}</th>
              {years.map((year) => <th key={year} scope="col" className={styles.year}>{year}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.type.documentId}>
                <th scope="row" className={styles.docName}><TypeName row={row} words={words} /></th>
                {years.map((year) => <td key={year} className={styles.cell}><Cell row={row} year={year} newest={year === years[0]} words={words} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ReportsYearPicker years={years} words={{ browseByYear: words.browseByYear, documentsFor: words.documentsFor }}>
        {years.map((year) => (
          <ul key={year} className={styles.list}>
            {rows.map((row) => (
              <li key={row.type.documentId} className={styles.listItem}>
                <TypeName row={row} words={words} />
                <Cell row={row} year={year} newest={year === years[0]} words={words} />
              </li>
            ))}
          </ul>
        ))}
      </ReportsYearPicker>
    </section>
  );
}

function TypeName({ row, words }: { row: ReportRow; words: Words }) {
  return (
    <span className={styles.type}>
      <span className={styles.typeName}>{row.type.name}</span>
      <span className={styles.frequency}>{row.type.frequency === 'Annual' ? words.annual : words.quarterly}</span>
    </span>
  );
}

/** One row's documents for one year: Q1–Q4 links, or the year's annual document (TBC in the newest year if not yet uploaded). */
function Cell({ row, year, newest, words }: { row: ReportRow; year: number; newest: boolean; words: Words }) {
  const docs = row.cells.get(year);
  if (row.type.frequency === 'Annual') {
    return <span className={styles.annual}><DocLink doc={docs?.get('Annual')} label={docs?.get('Annual') || !newest ? String(year) : words.tbc} name={`${row.type.name} ${year}`} boxed words={words} /></span>;
  }
  return (
    <span className={styles.quarters}>
      {QUARTERS.map((q) => <DocLink key={q} doc={docs?.get(q)} label={q} name={`${row.type.name} ${q} ${year}`} words={words} />)}
    </span>
  );
}

/** A document link, named in full with its file type and size for screen readers and on hover; greyed out when missing. */
function DocLink({ doc, label, name, boxed, words }: { doc?: ReportDoc; label: string; name: string; boxed?: boolean; words: Words }) {
  const className = `${styles.doc} ${boxed ? styles.boxed : ''}`;
  if (!doc) return <span className={`${className} ${styles.missing}`}><span aria-hidden="true">{label}</span><span className="visually-hidden">{`${name}: ${words.notYetAvailable}`}</span></span>;
  const full = `${words.download} ${name}${doc.info ? ` (${doc.info})` : ''}`;
  return <a href={doc.href} className={className} aria-label={full} title={full} target="_blank" rel="noopener noreferrer">{label}</a>;
}
