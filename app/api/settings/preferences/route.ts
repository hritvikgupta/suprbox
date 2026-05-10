import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { getPreferences, updatePreferences } from '@/lib/settings/preferences';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const prefs = await getPreferences(user.id);
  return NextResponse.json(prefs);
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const next = await updatePreferences(user.id, body ?? {});
  return NextResponse.json(next);
}
