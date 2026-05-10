import { actions, conditionFields, operators, ruleTypes, severities } from '@/lib/rules/catalog';
import type { Action, ConditionField, Operator, RuleType, ScopeMode, Severity } from '@/lib/rules/types';

export type CreateRuleInput = {
  title: string;
  vaultId: number | null;
  active: boolean;
  ruleType: RuleType;
  conditionField: ConditionField;
  operator: Operator;
  conditionValue: string;
  action: Action;
  severity: Severity;
  config: Record<string, unknown>;
  icon: string;
  color: string;
  description?: string;
  sourceRuleId?: number | null;
  scopeMode?: ScopeMode;
};

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; error: string };

function readEnum<T extends string>(value: unknown, allowed: Set<string>, fallback: T): T {
  return (typeof value === 'string' && allowed.has(value) ? value : fallback) as T;
}

function readText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function readBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function readNullableInt(value: unknown): number | null {
  if (value === null || value === '' || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function readConfig(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function parseCreateRulePayload(body: unknown): ValidationResult<CreateRuleInput> {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const raw = body as Record<string, unknown>;

  const sourceRuleId = readNullableInt(raw.sourceRuleId);
  const vaultId = readNullableInt(raw.vaultId);
  if (vaultId !== null && (!Number.isInteger(vaultId) || vaultId <= 0)) {
    return { ok: false, error: 'Invalid vault scope.' };
  }
  if (sourceRuleId !== null && (!Number.isInteger(sourceRuleId) || sourceRuleId <= 0)) {
    return { ok: false, error: 'Invalid source rule.' };
  }

  const ruleType = readEnum<RuleType>(raw.ruleType, ruleTypes, 'classification');
  const conditionField = readEnum<ConditionField>(raw.conditionField, conditionFields, 'document.sensitivity');
  const operator = readEnum<Operator>(raw.operator, operators, 'in');
  const action = readEnum<Action>(raw.action, actions, 'deny');
  const severity = readEnum<Severity>(raw.severity, severities, 'medium');

  const input: CreateRuleInput = {
    title: readText(raw.title),
    vaultId,
    active: readBool(raw.active, true),
    ruleType,
    conditionField,
    operator,
    conditionValue: readText(raw.conditionValue, 'Restricted'),
    action,
    severity,
    config: readConfig(raw.config),
    icon: typeof raw.icon === 'string' ? raw.icon : 'Shield',
    color: typeof raw.color === 'string' ? raw.color : 'coral',
    description: typeof raw.description === 'string' ? raw.description.trim() : undefined,
    sourceRuleId,
    scopeMode: typeof raw.scopeMode === 'string' ? (raw.scopeMode as ScopeMode) : undefined,
  };

  if (sourceRuleId === null && (!input.title || !input.conditionValue)) {
    return { ok: false, error: 'Rule name and condition value are required.' };
  }

  if (
    (input.operator === 'equals' || input.operator === 'not_equals') &&
    input.conditionValue.split(',').map((v) => v.trim()).filter(Boolean).length > 1
  ) {
    input.operator = 'in';
  }

  return { ok: true, data: input };
}

export type PatchRuleInput = Partial<
  Pick<
    CreateRuleInput,
    | 'title'
    | 'active'
    | 'ruleType'
    | 'conditionField'
    | 'operator'
    | 'conditionValue'
    | 'action'
    | 'severity'
    | 'config'
    | 'icon'
    | 'color'
    | 'description'
  >
>;

export function parsePatchRulePayload(body: unknown): ValidationResult<PatchRuleInput> {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }
  const raw = body as Record<string, unknown>;
  const out: PatchRuleInput = {};

  if (typeof raw.title === 'string') out.title = raw.title.trim();
  if (typeof raw.active === 'boolean') out.active = raw.active;
  if (typeof raw.ruleType === 'string' && ruleTypes.has(raw.ruleType)) out.ruleType = raw.ruleType as RuleType;
  if (typeof raw.conditionField === 'string' && conditionFields.has(raw.conditionField))
    out.conditionField = raw.conditionField as ConditionField;
  if (typeof raw.operator === 'string' && operators.has(raw.operator)) out.operator = raw.operator as Operator;
  if (typeof raw.conditionValue === 'string') out.conditionValue = raw.conditionValue.trim();
  if (typeof raw.action === 'string' && actions.has(raw.action)) out.action = raw.action as Action;
  if (typeof raw.severity === 'string' && severities.has(raw.severity)) out.severity = raw.severity as Severity;
  if (raw.config && typeof raw.config === 'object' && !Array.isArray(raw.config))
    out.config = raw.config as Record<string, unknown>;
  if (typeof raw.icon === 'string') out.icon = raw.icon;
  if (typeof raw.color === 'string') out.color = raw.color;
  if (typeof raw.description === 'string') out.description = raw.description.trim();

  if (
    (out.operator === 'equals' || out.operator === 'not_equals') &&
    typeof out.conditionValue === 'string' &&
    out.conditionValue.split(',').map((v) => v.trim()).filter(Boolean).length > 1
  ) {
    out.operator = 'in';
  }

  return { ok: true, data: out };
}
