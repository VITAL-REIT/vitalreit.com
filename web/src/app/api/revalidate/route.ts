import { revalidateTag } from 'next/cache';
import { secretMatches } from '@/lib/secrets';

/**
 * Strapi's webhook calls this when an entry is published, unpublished or deleted
 * (Strapi: Settings → Webhooks, header x-revalidate-secret = REVALIDATE_SECRET).
 *
 * It marks all Strapi data as stale, not just the edited type: content is linked across types (properties on the
 * homepage, people in leadership groups, Global on every page), so refreshing one type would miss pages.
 * `expire: 0` means the next visit to any page waits for fresh data rather than seeing the old version once.
 * Only POST is accepted; other methods get 405 from Next.js.
 */
export async function POST(request: Request) {
  if (!secretMatches(request.headers.get('x-revalidate-secret'), process.env.REVALIDATE_SECRET)) {
    return Response.json({ revalidated: false, error: 'Invalid or missing secret' }, { status: 401 });
  }
  // Strapi sends { event, model, entry… }; it's only echoed back to make the webhook's log in Strapi readable.
  const body = (await request.json().catch(() => null)) as { event?: string; model?: string } | null;
  revalidateTag('strapi', { expire: 0 });
  return Response.json({ revalidated: true, event: body?.event ?? null, model: body?.model ?? null });
}
