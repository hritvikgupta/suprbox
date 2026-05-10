import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { approvals } from '@/lib/db/schema';
import { authenticateAgent } from '@/lib/middleware/with-agent-key';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: RouteContext) {
  const auth = await authenticateAgent(request);
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  const approvalId = Number(id);
  if (!Number.isInteger(approvalId)) return NextResponse.json({ error: 'invalid_id' }, { status: 400 });

  const row = await getDb()
    .select()
    .from(approvals)
    .where(and(eq(approvals.id, approvalId), eq(approvals.agentKeyId, auth.key.id)))
    .then((__r) => __r[0]);
  if (!row) return NextResponse.json({ error: 'approval_not_found' }, { status: 404 });

  return NextResponse.json({
    id: row.id,
    status: row.status,
    operation: row.operation,
    documentId: row.documentId,
    decidedAt: row.decidedAt,
    reason: row.reason,
  });
}
