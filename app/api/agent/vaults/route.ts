import { NextResponse } from 'next/server';
import { inArray } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { vaults } from '@/lib/db/schema';
import { authenticateAgent } from '@/lib/middleware/with-agent-key';

export async function GET(request: Request) {
  const auth = await authenticateAgent(request);
  if (!auth.ok) return auth.response;

  if (auth.key.vaultIds.length === 0) {
    return NextResponse.json({ vaults: [] });
  }

  const rows = await getDb()
    .select({ id: vaults.id, name: vaults.name, description: vaults.description })
    .from(vaults)
    .where(inArray(vaults.id, auth.key.vaultIds))
    .all();

  return NextResponse.json({
    agent: { name: auth.key.agentName, scopes: auth.key.scopes },
    vaults: rows,
  });
}
