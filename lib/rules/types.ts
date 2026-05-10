export type RuleType =
  | 'classification'
  | 'data-detector'
  | 'path-pattern'
  | 'operation'
  | 'rate-limit'
  | 'time-window'
  | 'read-scope'
  | 'copy-protection'
  | 'session-ttl';

export type Operator =
  | 'equals'
  | 'not_equals'
  | 'in'
  | 'contains'
  | 'matches_glob'
  | 'greater_than'
  | 'outside_window'
  | 'applies_to_all'
  | 'matches_tag'
  | 'matches_path';

export type Action =
  | 'deny'
  | 'require_approval'
  | 'allow_audit'
  | 'allow_alert'
  | 'throttle'
  | 'block_alert'
  | 'redact_then_allow'
  | 'enforce_capability'
  | 'enforce_lease';

export type Severity = 'low' | 'medium' | 'high' | 'critical';
export type ScopeMode = 'all' | 'tag' | 'path';

export type ConditionField =
  | 'document.sensitivity'
  | 'document.tags'
  | 'document.path'
  | 'document.name'
  | 'document.content'
  | 'document.detectedData'
  | 'request.operation'
  | 'request.count'
  | 'request.time'
  | 'request.scope';

export type RuleContext = {
  document: {
    sensitivity?: string;
    tags?: string[];
    path?: string;
    name?: string;
    content?: string;
    detectedData?: string[];
  };
  request: {
    operation?: string;
    count?: number;
    time?: Date | string;
  };
};

export type RuleDecision = {
  matched: boolean;
  action: string;
  severity: string;
  reason: string;
};
