import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { vaults } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { eq } from 'drizzle-orm';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const data = await getDb().select().from(vaults).where(eq(vaults.userId, user.id)).all();
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const result = await getDb().insert(vaults).values({ ...body, userId: user.id }).returning();
  return NextResponse.json(result[0]);
}
