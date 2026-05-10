import type { Action, ConditionField, Operator, RuleType } from './types';

export const ruleTypeLabels: Record<RuleType, string> = {
  classification: 'Classification',
  'data-detector': 'Data detector',
  'path-pattern': 'Content keywords',
  operation: 'Edit & delete',
  'rate-limit': 'Rate limit',
  'time-window': 'Time window',
  'read-scope': 'Read scope',
  'copy-protection': 'Copy & download',
  'session-ttl': 'Session TTL',
};

export const actionLabels: Record<Action, string> = {
  deny: 'Deny request',
  require_approval: 'Require human approval',
  allow_audit: 'Allow and audit',
  allow_alert: 'Allow and alert',
  throttle: 'Throttle requester',
  block_alert: 'Block and alert',
  redact_then_allow: 'Redact and allow',
  enforce_capability: 'Enforce capability',
  enforce_lease: 'Expire lease',
};

export const fieldLabels: Record<ConditionField, string> = {
  'document.sensitivity': 'document sensitivity',
  'document.tags': 'document tags',
  'document.path': 'document path',
  'document.name': 'document name',
  'document.content': 'document text',
  'document.detectedData': 'detected data',
  'request.operation': 'request operation',
  'request.count': 'request volume',
  'request.time': 'request time',
  'request.scope': 'request scope',
};

export const operatorLabels: Record<Operator, string> = {
  equals: 'is exactly',
  not_equals: 'is not',
  in: 'matches any selected value',
  contains: 'contains any selected value',
  matches_glob: 'matches this pattern',
  greater_than: 'exceeds this limit',
  outside_window: 'is outside this window',
  applies_to_all: 'applies to all requests',
  matches_tag: 'applies to documents tagged',
  matches_path: 'applies to paths matching',
};

export type ActionMeta = { label: string; chip: string; description: string };

export const actionMeta: Record<Action, ActionMeta> = {
  deny: { label: 'Deny request', chip: 'Block', description: 'Return no document content and log a denied access event.' },
  require_approval: { label: 'Require approval', chip: 'Review', description: 'Hold the request until a human reviewer approves it.' },
  allow_audit: { label: 'Allow and audit', chip: 'Log', description: 'Allow access and write a full audit event.' },
  allow_alert: { label: 'Allow and alert', chip: 'Notify', description: 'Allow access and notify the vault owner.' },
  throttle: { label: 'Throttle requester', chip: 'Limit', description: 'Slow or reject requests after the threshold is exceeded.' },
  block_alert: { label: 'Block and alert', chip: 'Escalate', description: 'Block access, audit it, and alert the security owner.' },
  redact_then_allow: {
    label: 'Redact and allow',
    chip: 'Redact',
    description: 'Strip detected data from the response before returning to the agent.',
  },
  enforce_capability: {
    label: 'Enforce capability',
    chip: 'Enforce',
    description: 'Apply the capability constraints defined above to every matching request.',
  },
  enforce_lease: {
    label: 'Expire lease',
    chip: 'Expire',
    description: 'End the agent lease after the configured duration. Further reads must re-acquire.',
  },
};

export function ruleTypeLabel(type: string): string {
  return (ruleTypeLabels as Record<string, string>)[type] || 'Reusable';
}

export function actionLabel(action: string): string {
  return (actionLabels as Record<string, string>)[action] || 'Deny request';
}

export function fieldLabel(field: string): string {
  return (fieldLabels as Record<string, string>)[field] || field;
}

export function operatorLabel(operator: string): string {
  return (operatorLabels as Record<string, string>)[operator] || operator;
}
