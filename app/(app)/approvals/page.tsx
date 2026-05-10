import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { agentKeys, approvals, documents } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import ApprovalsClient from './client';

export default async function ApprovalsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const db = getDb();
  const rows = await db.select().from(approvals).where(eq(approvals.userId, user.id)).all();
  const allKeys = await db.select().from(agentKeys).where(eq(agentKeys.userId, user.id)).all();
  const allDocs = await db.select().from(documents).where(eq(documents.userId, user.id)).all();

  const keyById = new Map(allKeys.map((row) => [row.id, row.agentName] as const));
  const docById = new Map(allDocs.map((row) => [row.id, row.name] as const));

  const enriched = rows.map((row) => ({
    id: row.id,
    operation: row.operation,
    status: row.status,
    documentId: row.documentId,
    documentName: docById.get(row.documentId) ?? `doc#${row.documentId}`,
    agentName: keyById.get(row.agentKeyId) ?? `agent#${row.agentKeyId}`,
    createdAt: row.createdAt ? row.createdAt.toISOString() : null,
    decidedAt: row.decidedAt ? row.decidedAt.toISOString() : null,
    reason: row.reason,
  }));

  return <ApprovalsClient initialApprovals={enriched} />;
}
