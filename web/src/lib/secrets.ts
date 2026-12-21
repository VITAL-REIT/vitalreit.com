import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Whether a secret sent with a request matches the expected one (REVALIDATE_SECRET, PREVIEW_SECRET).
 * Compares in constant time so the answer can't be guessed from how long it takes. An unset expected secret
 * never matches, so a route stays shut until its secret is configured.
 */
export function secretMatches(given: string | null | undefined, expected: string | undefined): boolean {
  if (!given || !expected) return false;
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(given), digest(expected));
}
