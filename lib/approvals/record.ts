import { getDb } from '@/lib/db';
import { approvals } from '@/lib/db/schema';

export async function recordApproval(input: {
  userId: number;
  agentKeyId: number;
  ruleId?: number;
  documentId: number;
  operation: string;
  snapshot: Record<string, unknown>;
}): Promise<number> {
  const db = getDb();
  const [created] = await db
    .insert(approvals)
    .values({
      userId: input.userId,
      agentKeyId: input.agentKeyId,
      ruleId: input.ruleId ?? null,
      documentId: input.documentId,
      operation: input.operation,
      requestSnapshot: JSON.stringify(input.snapshot),
      status: 'pending',
    })
    .returning();
  return created.id;
}
