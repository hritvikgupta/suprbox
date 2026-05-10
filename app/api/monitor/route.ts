import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { monitorEvents } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { eq } from 'drizzle-orm';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const data = await getDb().select().from(monitorEvents).where(eq(monitorEvents.userId, user.id)).all();
  return NextResponse.json(data);
}
