import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { secretMatches } from '@/lib/secrets';

/**
 * Strapi's Preview button opens /api/preview?secret=…&url=/portfolio/1095-carling&status=draft
 * (built in cms/config/admin.ts). With the right PREVIEW_SECRET it turns on draft mode, so the page shows
 * Strapi's draft content, and opens the page. status=published turns draft mode off, to compare with the live page.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  if (!secretMatches(params.get('secret'), process.env.PREVIEW_SECRET)) {
    return new Response('Invalid or missing preview secret', { status: 401 });
  }
  // Only paths on this site: "/…", never "//other.site" or "/\other.site", which browsers treat as another website.
  const url = params.get('url') || '/';
  if (!url.startsWith('/') || url.startsWith('//') || url.includes('\\')) {
    return new Response('Preview URL must be a path on this site', { status: 400 });
  }
  const draft = await draftMode();
  if (params.get('status') === 'published') draft.disable();
  else draft.enable();
  redirect(url);
}
