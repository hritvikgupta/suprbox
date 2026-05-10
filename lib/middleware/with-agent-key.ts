import { NextResponse } from 'next/server';
import { verifyAgentKey } from '@/lib/auth/agent-keys';
import type { VerifiedKey } from '@/lib/auth/agent-keys';
import { hasScope, vaultPermitted } from '@/lib/auth/scopes';
import type { AgentScope } from '@/lib/auth/scopes';

export type AgentAuthOk = { ok: true; key: VerifiedKey };
export type AgentAuthFail = { ok: false; response: NextResponse };
export type AgentAuthResult = AgentAuthOk | AgentAuthFail;

export async function authenticateAgent(request: Request): Promise<AgentAuthResult> {
  const authorization = request.headers.get('authorization');
  const key = await verifyAgentKey(authorization);
  if (!key) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'unauthorized', message: 'Invalid or missing agent key.' },
        { status: 401 },
      ),
    };
  }
  return { ok: true, key };
}

export function requireScope(key: VerifiedKey, scope: AgentScope): NextResponse | null {
  if (!hasScope(key.scopes, scope)) {
    return NextResponse.json(
      { error: 'insufficient_scope', message: `This key is missing the ${scope} scope.` },
      { status: 403 },
    );
  }
  return null;
}

export function requireVault(key: VerifiedKey, vaultId: number): NextResponse | null {
  if (!vaultPermitted(key.vaultIds, vaultId)) {
    return NextResponse.json(
      { error: 'vault_forbidden', message: 'This key is not bound to that vault.' },
      { status: 403 },
    );
  }
  return null;
}
