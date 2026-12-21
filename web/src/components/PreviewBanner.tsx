'use client';

import { usePathname } from 'next/navigation';
import styles from './PreviewBanner.module.css';

/**
 * Shown on every page (a bar floating at the bottom of the screen) while draft mode is on (Strapi's Preview button), so a draft is never mistaken
 * for the live page. "Exit preview" turns draft mode off and reloads the same page. A plain link, not next/link:
 * prefetching the exit route would turn draft mode off by itself.
 */
export function PreviewBanner({ words }: { words: { previewing: string; exitPreview: string } }) {
  const path = usePathname();
  return (
    <div className={styles.banner} role="status">
      <span>{words.previewing}</span>
      <a href={`/api/exit-preview?url=${encodeURIComponent(path)}`} className={styles.exit}>{words.exitPreview}</a>
    </div>
  );
}
