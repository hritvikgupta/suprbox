import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { vaults } from '@/lib/db/schema';
import { authenticateAgent, requireScope, requireVault } from '@/lib/middleware/with-agent-key';
import { documentsInVault } from '@/lib/documents/membership';
import { parseTags } from '@/lib/documents/metadata';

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
