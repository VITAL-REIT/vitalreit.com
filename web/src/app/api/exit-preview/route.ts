import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';

/** "Exit preview" in the preview banner: turns draft mode off and returns to the same page, now showing published content. */
export async function GET(request: NextRequest) {
  (await draftMode()).disable();
  const back = request.nextUrl.searchParams.get('url') || '/';
  redirect(back.startsWith('/') && !back.startsWith('//') && !back.includes('\\') ? back : '/');
}
