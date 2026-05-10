import crypto from 'crypto';

export function randomId(bytes = 16): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function generateAgentKey(): { keyId: string; secret: string; full: string } {
  const keyId = `sb_live_${randomId(8)}`;
  const secret = randomId(24);
  return { keyId, secret, full: `${keyId}.${secret}` };
}

export function hashAgentSecret(secret: string, keyId: string): string {
  return crypto.createHmac('sha256', keyId).update(secret).digest('hex');
}

export function timingSafeEquals(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function generateSessionId(): string {
  return `sess_${randomId(16)}`;
}
