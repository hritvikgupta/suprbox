export type AgentScope = 'read' | 'write' | 'delete' | 'admin';

export const validScopes: AgentScope[] = ['read', 'write', 'delete', 'admin'];

export function parseScopes(raw: string): AgentScope[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is AgentScope => validScopes.includes(value as AgentScope));
  } catch {
    return [];
  }
}

export function hasScope(scopes: AgentScope[], required: AgentScope): boolean {
  if (scopes.includes('admin')) return true;
  return scopes.includes(required);
}

export function parseVaultIds(raw: string): number[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is number => Number.isInteger(value));
  } catch {
    return [];
  }
}

export function vaultPermitted(vaultIds: number[], target: number): boolean {
  if (vaultIds.length === 0) return false;
  return vaultIds.includes(target);
}
