import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { approvals } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const rows = await getDb().select().from(approvals).where(eq(approvals.userId, user.id)).all();
  return NextResponse.json(rows);
}
