import { NextResponse } from 'next/server';
import type { MergedDecision } from '@/lib/rules/merge';
import { buildPolicyHeaders } from './headers';

export function denied(decision: MergedDecision, message = 'Request denied by policy.') {
  const ruleId = decision.appliedRuleIds[0];
  return NextResponse.json(
    {
      error: 'denied',
      message,
      ruleId,
      reasons: decision.reasons,
    },
    { status: 403, headers: buildPolicyHeaders(decision) },
  );
}

export function pending(approvalId: number, decision: MergedDecision) {
  return NextResponse.json(
    { status: 'pending', approvalId, reasons: decision.reasons, action: 'poll' },
    { status: 202, headers: buildPolicyHeaders(decision) },
  );
}

export function throttled(decision: MergedDecision, retryAfterSeconds = 60) {
  return NextResponse.json(
    {
      error: 'throttled',
      message: 'Rate limit exceeded.',
      rateLimitPerHour: decision.capabilities.rateLimitPerHour,
    },
    {
      status: 429,
      headers: {
        ...buildPolicyHeaders(decision),
        'Retry-After': String(retryAfterSeconds),
      },
    },
  );
}

export function leaseExpired(decision: MergedDecision) {
  return NextResponse.json(
    { error: 'lease_expired', message: 'Agent session expired. Acquire a new session.', action: 'reauthorize' },
    { status: 401, headers: buildPolicyHeaders(decision) },
  );
}

export function ok(body: unknown, decision: MergedDecision, extras?: Parameters<typeof buildPolicyHeaders>[1]) {
  return NextResponse.json(body, { headers: buildPolicyHeaders(decision, extras) });
}

export function okText(text: string, decision: MergedDecision, extras?: Parameters<typeof buildPolicyHeaders>[1]) {
  return new NextResponse(text, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', ...buildPolicyHeaders(decision, extras) },
  });
}

export function okBinary(
  buffer: Buffer,
  contentType: string,
  decision: MergedDecision,
  extras?: Parameters<typeof buildPolicyHeaders>[1],
) {
  return new NextResponse(new Uint8Array(buffer), {
    headers: { 'Content-Type': contentType, ...buildPolicyHeaders(decision, extras) },
  });
}
