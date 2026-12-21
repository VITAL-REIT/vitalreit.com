import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { draftMode } from 'next/headers';

/**
 * The only way the site talks to Strapi. Runs on the server only ('server-only' makes the build fail
 * if browser code imports it), so STRAPI_API_TOKEN never reaches the browser.
 *
 * Responses are cached and refreshed every minute ('minutes' profile). Each is tagged with its content
 * type ("strapi:homepage", "strapi:news-events"…); Strapi's publish webhook (app/api/revalidate) refreshes them instantly.
 *
 * In draft mode (Strapi's Preview button, app/api/preview) every request asks for draft content. Next.js skips the
 * cache while draft mode is on, so previews are always current and never cached for visitors.
 */
type Query = Record<string, unknown>;

export class StrapiError extends Error {}

/** Builds Strapi's bracket query string: { populate: { link: true } } → "populate[link]=true". */
export function toQuery(obj: Query, prefix = ''): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue;
    const name = prefix ? `${prefix}[${key}]` : key;
    if (Array.isArray(value)) value.forEach((v, i) => parts.push(typeof v === 'object' ? toQuery(v as Query, `${name}[${i}]`) : `${encodeURIComponent(`${name}[${i}]`)}=${encodeURIComponent(String(v))}`));
    else if (value !== null && typeof value === 'object') parts.push(toQuery(value as Query, name));
    else parts.push(`${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`);
  }
  return parts.filter(Boolean).join('&');
}

/**
 * GET /api/<path>. Returns null for a 404 (e.g. a single type nobody has created yet).
 * `tag` is the content type's plural API name, used for cache invalidation.
 */
export async function strapiGet<T>(path: string, query: Query, tag: string): Promise<T | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag('strapi', `strapi:${tag}`);

  const base = process.env.STRAPI_URL?.replace(/\/+$/, '');
  const token = process.env.STRAPI_API_TOKEN;
  if (!base) throw new StrapiError('STRAPI_URL is not set. Add it to web/.env.local (locally) or the Vercel project settings.');
  if (!token) throw new StrapiError('STRAPI_API_TOKEN is not set. Add a read-only Strapi API token to web/.env.local or the Vercel project settings.');

  const { isEnabled: draft } = await draftMode();
  const url = `${base}/api/${path}?${toQuery(draft ? { ...query, status: 'draft' } : query)}`;
  let res: Response;
  try {
    res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  } catch (e) {
    throw new StrapiError(`Could not reach Strapi at ${base} (${(e as Error).message}). Check STRAPI_URL and that Strapi is running.`);
  }
  if (res.status === 404) return null;
  if (res.status === 401 || res.status === 403) {
    throw new StrapiError(`Strapi refused the API token for /api/${path} (HTTP ${res.status}). Check STRAPI_API_TOKEN, and that the token has find and findOne on this content type.`);
  }
  if (!res.ok) throw new StrapiError(`Strapi returned HTTP ${res.status} for /api/${path}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as T;
}

/** Strapi Cloud returns absolute media URLs; local Strapi returns /uploads/… paths. */
export function mediaUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  return url.startsWith('/') ? `${process.env.STRAPI_URL?.replace(/\/+$/, '')}${url}` : url;
}

/** Where a download points: the uploaded file if there is one, otherwise the URL typed in Strapi. */
export function fileHref(item: { file?: { url: string } | null; url?: string | null }): string | null {
  return mediaUrl(item.file?.url) ?? (item.url || null);
}
