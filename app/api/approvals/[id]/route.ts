import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { approvals } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const approvalId = Number(id);
  if (!Number.isInteger(approvalId)) return NextResponse.json({ error: 'Invalid approval id' }, { status: 400 });

  const body = await request.json().catch(() => null);
  const status = typeof body?.status === 'string' && ['approved', 'denied'].includes(body.status) ? body.status : null;
  if (!status) return NextResponse.json({ error: 'status must be approved or denied' }, { status: 400 });

  const reason = typeof body?.reason === 'string' ? body.reason.trim() : null;
  const db = getDb();

  const [updated] = await db
    .update(approvals)
    .set({ status, decidedBy: user.id, decidedAt: new Date(), reason })
    .where(and(eq(approvals.id, approvalId), eq(approvals.userId, user.id)))
    .returning();
  if (!updated) return NextResponse.json({ error: 'approval_not_found' }, { status: 404 });
  return NextResponse.json(updated);
}
