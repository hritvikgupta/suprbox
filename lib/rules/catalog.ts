import type { Action, ConditionField, Operator, RuleType, ScopeMode, Severity } from './types';

export type RuleTemplate = {
  id: RuleType;
  label: string;
  description: string;
  iconName: string;
  color: string;
  defaults: {
    title: string;
    field: ConditionField;
    operator: Operator;
    value: string;
    action: Action;
    severity: Severity;
    config: Record<string, unknown>;
    scopeMode: ScopeMode;
  };
};

export const ruleTemplates: RuleTemplate[] = [
  {
    id: 'classification',
    label: 'Classification',
    description: 'Match document sensitivity, tags, or labels.',
    iconName: 'Shield',
    color: 'coral',
    defaults: {
      title: 'Restricted document access',
      field: 'document.sensitivity',
      operator: 'in',
      value: 'Restricted, Confidential',
      action: 'require_approval',
      severity: 'high',
      config: {},
      scopeMode: 'all',
    },
  },
  {
    id: 'data-detector',
    label: 'Data detector',
    description: 'Detect PII, secrets, or regulated data in documents.',
    iconName: 'EyeOff',
    color: 'amber',
    defaults: {
      title: 'PII redaction policy',
      field: 'document.detectedData',
      operator: 'contains',
      value: 'SSN, Email, Phone',
      action: 'redact_then_allow',
      severity: 'critical',
      config: { redactTypes: ['SSN', 'Email', 'Phone'] },
      scopeMode: 'all',
    },
  },
  {
    id: 'path-pattern',
    label: 'Content keywords',
    description: 'Fire when the document text contains any of these phrases.',
    iconName: 'FileX',
    color: 'red',
    defaults: {
      title: 'Sensitive keyword match',
      field: 'document.content',
      operator: 'contains',
      value: '',
      action: 'deny',
      severity: 'high',
      config: {},
      scopeMode: 'all',
    },
  },
  {
    id: 'operation',
    label: 'Edit & delete',
    description: 'Control write, edit, delete, and export operations.',
    iconName: 'AlertTriangle',
    color: 'purple',
    defaults: {
      title: 'Block destructive operations',
      field: 'request.operation',
      operator: 'in',
      value: 'edit, delete, export',
      action: 'block_alert',
      severity: 'critical',
      config: {},
      scopeMode: 'all',
    },
  },
  {
    id: 'rate-limit',
    label: 'Rate limit',
    description: 'Cap how many reads an agent can make per hour.',
    iconName: 'ListFilter',
    color: 'blue',
    defaults: {
      title: 'Hourly read cap',
      field: 'request.count',
      operator: 'greater_than',
      value: '50',
      action: 'throttle',
      severity: 'medium',
      config: { windowHours: 1 },
      scopeMode: 'all',
    },
  },
  {
    id: 'time-window',
    label: 'Time window',
    description: 'Restrict access to approved hours of operation.',
    iconName: 'Clock',
    color: 'teal',
    defaults: {
      title: 'Business hours only',
      field: 'request.time',
      operator: 'outside_window',
      value: 'Mon-Fri 09:00-18:00',
      action: 'deny',
      severity: 'medium',
      config: {},
      scopeMode: 'all',
    },
  },
  {
    id: 'read-scope',
    label: 'Read scope',
    description: 'Limit what the agent gets back: metadata, content, or excerpts.',
    iconName: 'BookOpen',
    color: 'indigo',
    defaults: {
      title: 'Excerpt only access',
      field: 'request.scope',
      operator: 'applies_to_all',
      value: 'all',
      action: 'enforce_capability',
      severity: 'medium',
      config: { capability: 'excerpt', maxPages: 5 },
      scopeMode: 'all',
    },
  },
  {
    id: 'copy-protection',
    label: 'Copy & download',
    description: 'Block downloads, raw bytes, or add watermarks before returning.',
    iconName: 'Ban',
    color: 'rose',
    defaults: {
      title: 'No copy or download',
      field: 'request.scope',
      operator: 'applies_to_all',
      value: 'all',
      action: 'enforce_capability',
      severity: 'high',
      config: { noDownload: true, watermark: true },
      scopeMode: 'all',
    },
  },
  {
    id: 'session-ttl',
    label: 'Session TTL',
    description: 'Expire the agent lease on a document after a fixed duration.',
    iconName: 'Hourglass',
    color: 'slate',
    defaults: {
      title: '15 minute lease',
      field: 'request.scope',
      operator: 'applies_to_all',
      value: 'all',
      action: 'enforce_lease',
      severity: 'medium',
      config: { ttlSeconds: 900 },
      scopeMode: 'all',
    },
  },
];

export const actionsForType: Record<RuleType, Action[]> = {
  classification: ['deny', 'require_approval', 'allow_audit', 'allow_alert'],
  'data-detector': ['redact_then_allow', 'require_approval', 'deny', 'block_alert'],
  'path-pattern': ['deny', 'require_approval', 'block_alert'],
  operation: ['deny', 'require_approval', 'block_alert'],
  'rate-limit': ['throttle', 'deny'],
  'time-window': ['deny', 'require_approval'],
  'read-scope': ['enforce_capability'],
  'copy-protection': ['enforce_capability'],
  'session-ttl': ['enforce_lease'],
};

export const sensitivityOptions = ['Internal', 'Confidential', 'Restricted'];
export const tagOptions = ['Finance', 'HR', 'Legal', 'Engineering', 'Marketing'];
export const detectedDataOptions = ['SSN', 'Email', 'Phone', 'Address', 'Credit card', 'API key'];
export const operationOptions = ['read', 'write', 'edit', 'delete', 'download', 'export'];
export const timeWindowOptions = ['Mon-Fri 09:00-18:00', 'Mon-Fri 08:00-20:00', 'Mon-Sun 00:00-23:59'];

export const severityOptions: Array<{ value: Severity; label: string; className: string }> = [
  { value: 'low', label: 'Low', className: 'chip-info' },
  { value: 'medium', label: 'Medium', className: 'chip-warn' },
  { value: 'high', label: 'High', className: 'chip-err' },
  { value: 'critical', label: 'Critical', className: 'chip-err' },
];

export const ttlPresets: Array<{ label: string; seconds: number }> = [
  { label: '5 minutes', seconds: 300 },
  { label: '15 minutes', seconds: 900 },
  { label: '30 minutes', seconds: 1800 },
  { label: '1 hour', seconds: 3600 },
];

export const ruleTypes: Set<string> = new Set(ruleTemplates.map((template) => template.id));
export const conditionFields: Set<string> = new Set([
  'document.sensitivity',
  'document.tags',
  'document.path',
  'document.name',
  'document.content',
  'document.detectedData',
  'request.operation',
  'request.count',
  'request.time',
  'request.scope',
]);
export const operators: Set<string> = new Set([
  'equals',
  'not_equals',
  'in',
  'contains',
  'matches_glob',
  'greater_than',
  'outside_window',
  'applies_to_all',
  'matches_tag',
  'matches_path',
]);
export const actions: Set<string> = new Set([
  'deny',
  'require_approval',
  'allow_audit',
  'allow_alert',
  'throttle',
  'block_alert',
  'redact_then_allow',
  'enforce_capability',
  'enforce_lease',
]);
export const severities: Set<string> = new Set(['low', 'medium', 'high', 'critical']);

export function templateForType(type: RuleType): RuleTemplate {
  return ruleTemplates.find((rule) => rule.id === type) || ruleTemplates[0];
}
