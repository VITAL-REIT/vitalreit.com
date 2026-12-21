import { fileHref } from './strapi';
import type { ReportFiling } from './types';

/**
 * Reports & Filings (3.1 wireframe): report types as rows, years as columns. Quarterly rows have Q1–Q4 in each
 * year, annual rows one document a year. Years are every year that has a document, newest first, so the range
 * follows what editors upload. Strapi allows one document per row, year and period; if two ever exist, the latest date wins.
 */
export const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;

export type ReportType = { documentId: string; name: string; frequency: 'Quarterly' | 'Annual'; order: number };
export type ReportDoc = { href: string; title: string; info: string | null };
export type ReportRow = { type: ReportType; cells: Map<number, Map<string, ReportDoc>> };

export function buildReportsTable(types: ReportType[], filings: ReportFiling[], lang: string) {
  const rows: ReportRow[] = [...types].sort((a, b) => a.order - b.order).map((type) => ({ type, cells: new Map() }));
  const byId = new Map(rows.map((row) => [row.type.documentId, row]));
  const dates = new Map<string, string>();
  const years = new Set<number>();

  for (const f of filings) {
    const row = f.reportType && byId.get(f.reportType.documentId);
    const href = fileHref({ file: f.file, url: f.externalUrl });
    // A quarterly row only shows quarters, an annual row only annual documents.
    const fits = row && (row.type.frequency === 'Annual' ? f.period === 'Annual' : (QUARTERS as readonly string[]).includes(f.period));
    if (!row || !href || !fits) continue;
    const key = `${row.type.documentId}|${f.year}|${f.period}`;
    if ((dates.get(key) ?? '') > f.date) continue;
    dates.set(key, f.date);
    years.add(f.year);
    if (!row.cells.has(f.year)) row.cells.set(f.year, new Map());
    row.cells.get(f.year)!.set(f.period, { href, title: f.title, info: fileInfo(f.file ?? null, href, lang) });
  }
  return { years: [...years].sort((a, b) => b - a), rows };
}

/** "PDF, 1.2 MB" from an upload (Strapi gives the size in KB), or just "PDF" from a link's address. */
export function fileInfo(file: { ext?: string; size?: number } | null, href: string, lang: string): string | null {
  const ext = (file?.ext ?? href.split(/[?#]/)[0].match(/\.(\w{2,5})$/)?.[0] ?? '').replace('.', '').toUpperCase();
  const size = file?.size ? formatSize(file.size, lang) : null;
  return [ext, size].filter(Boolean).join(', ') || null;
}

function formatSize(kb: number, lang: string) {
  const number = (n: number) => n.toLocaleString(lang === 'fr' ? 'fr-CA' : 'en-CA', { maximumFractionDigits: 1 });
  return kb >= 1024 ? `${number(kb / 1024)} ${lang === 'fr' ? 'Mo' : 'MB'}` : `${number(Math.max(kb, 1))} ${lang === 'fr' ? 'Ko' : 'KB'}`;
}
