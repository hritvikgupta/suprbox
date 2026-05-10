import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { revokeAgentKey } from '@/lib/auth/agent-keys';

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, ctx: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const keyId = Number(id);
  if (!Number.isInteger(keyId)) return NextResponse.json({ error: 'Invalid key id' }, { status: 400 });
  await revokeAgentKey(user.id, keyId);
  return NextResponse.json({ ok: true });
}
