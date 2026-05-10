import type { MergedDecision } from '@/lib/rules/merge';

export function buildPolicyHeaders(
  decision: MergedDecision,
  extras?: { leaseExpiresAt?: Date; redacted?: string[] },
): Record<string, string> {
  const headers: Record<string, string> = {};
  if (decision.capabilities.read) headers['X-Policy-Capability'] = decision.capabilities.read;
  if (decision.capabilities.maxPages) headers['X-Policy-Max-Pages'] = String(decision.capabilities.maxPages);
  if (decision.capabilities.watermark) headers['X-Policy-Watermark'] = 'true';
  if (decision.capabilities.noRawBytes) headers['X-Policy-No-Raw-Bytes'] = 'true';
  if (decision.capabilities.noDownload) headers['X-Policy-No-Download'] = 'true';
  if (extras?.redacted && extras.redacted.length > 0) headers['X-Policy-Redacted'] = extras.redacted.join(',');
  if (extras?.leaseExpiresAt) headers['X-Lease-Expires-At'] = extras.leaseExpiresAt.toISOString();
  if (decision.appliedRuleIds.length > 0) headers['X-Rules-Applied'] = decision.appliedRuleIds.join(',');
  return headers;
}
