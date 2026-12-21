'use client';

import { useState, useSyncExternalStore } from 'react';
import { SocialIcon } from './Icons';
import styles from './ShareLinks.module.css';

type Words = { share: string; copyLink: string; linkCopied: string; shareOn: string };

const noSubscribe = () => () => {};
/** The page's address without its query or #fragment, read in the browser (so it is right on every domain: preview, live). */
const pageUrl = () => `${location.origin}${location.pathname}`;

/**
 * Copy link, X, Facebook and LinkedIn (3.2.X wireframe). Plain share links: nothing is loaded from those sites
 * until someone clicks. They need the page's full address, which is filled in once the page has loaded.
 */
export function ShareLinks({ title, words }: { title: string; words: Words }) {
  const url = useSyncExternalStore(noSubscribe, pageUrl, () => '');
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const targets = [
    { platform: 'X', href: `https://x.com/intent/post?url=${u}&text=${encodeURIComponent(title)}` },
    { platform: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { platform: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
  ];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* Clipboard blocked: the address bar still has the link. */ }
  };

  return (
    <div className={styles.share} role="group" aria-label={words.share}>
      <button type="button" className={styles.copy} onClick={copy} disabled={!url}>
        <CopyIcon />{copied ? words.linkCopied : words.copyLink}
      </button>
      <span className="visually-hidden" aria-live="polite">{copied ? words.linkCopied : ''}</span>
      {targets.map(({ platform, href }) => (
        <a key={platform} href={url ? href : undefined} target="_blank" rel="noopener noreferrer" className={styles.icon}
          aria-label={words.shareOn.replace('{platform}', platform)}>
          <SocialIcon platform={platform} />
        </a>
      ))}
    </div>
  );
}

const CopyIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </svg>
);
