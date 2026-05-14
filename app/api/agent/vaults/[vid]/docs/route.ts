import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { approvals, documents, vaults } from '@/lib/db/schema';
import { authenticateAgent, requireScope, requireVault } from '@/lib/middleware/with-agent-key';
import { verifyAgentSession } from '@/lib/auth/agent-sessions';
import { addDocumentToVault, documentsInVault } from '@/lib/documents/membership';
import { iconForMime, parseTags, tagClassFor } from '@/lib/documents/metadata';
import { storeBlob } from '@/lib/documents/storage';
import { indexDocument } from '@/lib/documents/index-doc';
import { ingestIntoMemories } from '@/lib/documents/memories';
import { humanFileSize, relativeTime } from '@/lib/utils/format';
import { writeAuditAndMonitor } from '@/lib/middleware/with-audit';
import { evaluateForRequest } from '@/lib/middleware/with-rule-evaluation';
import { denied, leaseExpired, pending, throttled } from '@/lib/api/responses';

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB hard cap on a single upload

function decodeBase64(input: string): Buffer | null {
  const stripped = input.replace(/^data:[^;]+;base64,/, '');
  try {
    return Buffer.from(stripped, 'base64');
  } catch {
    return null;
  }
}

async function recordApproval(input: {
  userId: number;
  agentKeyId: number;
  ruleId?: number;
  documentId: number;
  operation: string;
  snapshot: Record<string, unknown>;
}) {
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

type RouteContext = { params: Promise<{ vid: string }> };

export async function GET(request: Request, ctx: RouteContext) {
  const auth = await authenticateAgent(request);
  if (!auth.ok) return auth.response;
  const scopeFail = requireScope(auth.key, 'read');
  if (scopeFail) return scopeFail;

  const { vid } = await ctx.params;
  const vaultId = Number(vid);
  if (!Number.isInteger(vaultId)) return NextResponse.json({ error: 'invalid_vault' }, { status: 400 });
  const vaultFail = requireVault(auth.key, vaultId);
  if (vaultFail) return vaultFail;

  const db = getDb();
  const vault = await db
    .select({ id: vaults.id, name: vaults.name })
    .from(vaults)
    .where(and(eq(vaults.id, vaultId), eq(vaults.userId, auth.key.userId)))
    .then((__r) => __r[0]);
  if (!vault) return NextResponse.json({ error: 'vault_not_found' }, { status: 404 });

  const docs = await documentsInVault(auth.key.userId, vaultId);
  const slim = docs.map((d) => ({
    id: d.id,
    name: d.name,
    modified: d.modified,
    size: d.size,
    tag: d.tag,
    sensitivity: d.sensitivity ?? d.tag,
    tags: parseTags(d.tags),
  }));
  return NextResponse.json({ vault: { id: vault.id, name: vault.name }, documents: slim });
}

export async function POST(request: Request, ctx: RouteContext) {
  const auth = await authenticateAgent(request);
  if (!auth.ok) return auth.response;
  const scopeFail = requireScope(auth.key, 'write');
  if (scopeFail) return scopeFail;

  const { vid } = await ctx.params;
  const vaultId = Number(vid);
  if (!Number.isInteger(vaultId)) {
    return NextResponse.json({ error: 'invalid_vault' }, { status: 400 });
  }
  const vaultFail = requireVault(auth.key, vaultId);
  if (vaultFail) return vaultFail;

  const db = getDb();
  const vault = await db
    .select({ id: vaults.id, name: vaults.name })
    .from(vaults)
    .where(and(eq(vaults.id, vaultId), eq(vaults.userId, auth.key.userId)))
    .then((__r) => __r[0]);
  if (!vault) return NextResponse.json({ error: 'vault_not_found' }, { status: 404 });

  const body = (await request.json().catch(() => null)) as
    | {
        name?: unknown;
        mime_type?: unknown;
        content_base64?: unknown;
        sensitivity?: unknown;
        tags?: unknown;
      }
    | null;
  if (!body) {
    return NextResponse.json({ error: 'invalid_body', message: 'Expected JSON.' }, { status: 400 });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const mimeType =
    typeof body.mime_type === 'string' && body.mime_type.trim()
      ? body.mime_type.trim()
      : 'application/octet-stream';
  const contentB64 = typeof body.content_base64 === 'string' ? body.content_base64 : '';

  if (!name) {
    return NextResponse.json(
      { error: 'invalid_body', message: 'name is required.' },
      { status: 400 },
    );
  }
  if (!contentB64) {
    return NextResponse.json(
      { error: 'invalid_body', message: 'content_base64 is required.' },
      { status: 400 },
    );
  }

  const buffer = decodeBase64(contentB64);
  if (!buffer) {
    return NextResponse.json(
      { error: 'invalid_body', message: 'content_base64 is not valid base64.' },
      { status: 400 },
    );
  }
  if (buffer.byteLength === 0) {
    return NextResponse.json(
      { error: 'invalid_body', message: 'content is empty.' },
      { status: 400 },
    );
  }
  if (buffer.byteLength > MAX_BYTES) {
    return NextResponse.json(
      {
        error: 'payload_too_large',
        message: `Body exceeds ${MAX_BYTES} bytes.`,
        sizeBytes: buffer.byteLength,
        maxBytes: MAX_BYTES,
      },
      { status: 413 },
    );
  }

  const explicitSensitivity =
    typeof body.sensitivity === 'string' && body.sensitivity.trim()
      ? body.sensitivity.trim()
      : null;
  let tags: string[] = [];
  if (Array.isArray(body.tags)) {
    tags = body.tags.map((v) => String(v).trim()).filter(Boolean);
  } else if (typeof body.tags === 'string') {
    tags = body.tags
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
  }

  // 1) Insert a placeholder doc row (no blob yet, not yet added to the vault).
  //    This gives the rule engine a documentId to evaluate against and the
  //    approval workflow a stable id to record against.
  const [placeholder] = await db
    .insert(documents)
    .values({
      userId: auth.key.userId,
      vaultId,
      name,
      icon: iconForMime(mimeType),
      modified: relativeTime(new Date()),
      size: humanFileSize(buffer.byteLength),
      tag: explicitSensitivity ?? 'Internal',
      tagClass: tagClassFor(explicitSensitivity),
      sensitivity: explicitSensitivity,
      tags: JSON.stringify(tags),
    })
    .returning();

  const rollback = async () => {
    await db.delete(documents).where(eq(documents.id, placeholder.id));
  };

  // 2) Resolve session (for Session-TTL rules that demand a lease).
  const sessionHeader = request.headers.get('x-session-id');
  let session: { sessionId: string; expiresAt: Date } | null = null;
  if (sessionHeader) {
    const verified = await verifyAgentSession(sessionHeader);
    if (verified.valid && verified.expiresAt) {
      session = { sessionId: sessionHeader, expiresAt: verified.expiresAt };
    }
  }

  // 3) Run the rule engine. Mirrors the write path's evaluateForRequest call.
  const evaluated = await evaluateForRequest({
    userId: auth.key.userId,
    vaultId: vault.id,
    documentId: placeholder.id,
    documentName: name,
    documentTag: explicitSensitivity ?? undefined,
    operation: 'create',
    agentKeyId: auth.key.id,
  });
  const decision = evaluated.decision;

  // 4) Lease check — same shape as the read path.
  if (decision.capabilities.leaseSeconds && !session) {
    await writeAuditAndMonitor({
      userId: auth.key.userId,
      agentKey: auth.key.keyId,
      agentName: auth.key.agentName,
      vaultId: vault.id,
      vaultName: vault.name,
      documentId: placeholder.id,
      documentName: name,
      operation: 'create',
      decision: { ...decision, outcome: 'deny' },
    });
    await rollback();
    return leaseExpired(decision);
  }

  // 5) Audit with the real decision.
  await writeAuditAndMonitor({
    userId: auth.key.userId,
    agentKey: auth.key.keyId,
    agentName: auth.key.agentName,
    vaultId: vault.id,
    vaultName: vault.name,
    documentId: placeholder.id,
    documentName: name,
    operation: 'create',
    decision,
  });

  // 6) Branch exactly like write / delete do.
  if (decision.outcome === 'deny') {
    await rollback();
    return denied(decision);
  }
  if (decision.outcome === 'require_approval') {
    const approvalId = await recordApproval({
      userId: auth.key.userId,
      agentKeyId: auth.key.id,
      ruleId: decision.appliedRuleIds[0],
      documentId: placeholder.id,
      operation: 'create',
      snapshot: { document: name, vault: vault.name, sizeBytes: buffer.byteLength },
    });
    // Keep the placeholder so the approval has something to reference,
    // but don't link it to the vault — it stays invisible to list_documents
    // until the agent retries after approval.
    return pending(approvalId, decision);
  }
  if (decision.outcome === 'throttle') {
    await rollback();
    return throttled(decision);
  }

  // 7) Allow → do the storage work and link it into the vault.
  try {
    await storeBlob({ documentId: placeholder.id, userId: auth.key.userId, mimeType, buffer });
    const indexed = await indexDocument({
      documentId: placeholder.id,
      buffer,
      mimeType,
      filename: name,
    });
    await ingestIntoMemories({ documentId: placeholder.id, userId: auth.key.userId });

    let finalSensitivity = explicitSensitivity;
    if (!explicitSensitivity && indexed.inferredSensitivity) {
      finalSensitivity = indexed.inferredSensitivity;
      await db
        .update(documents)
        .set({ tag: finalSensitivity, tagClass: tagClassFor(finalSensitivity) })
        .where(eq(documents.id, placeholder.id));
    }

    await addDocumentToVault(auth.key.userId, vaultId, placeholder.id);

    return NextResponse.json(
      {
        id: placeholder.id,
        name,
        mimeType,
        sizeBytes: buffer.byteLength,
        sensitivity: finalSensitivity ?? 'Internal',
        tags,
        vault: { id: vault.id, name: vault.name },
        policy_applied: { operation: 'create', appliedRuleIds: decision.appliedRuleIds },
      },
      { status: 201 },
    );
  } catch (err) {
    await rollback();
    throw err;
  }
}
