import type { rules } from '@/lib/db/schema';
import { globToRegex } from '@/lib/utils/glob';
import { isOutsideWindow } from '@/lib/utils/time';
import type { RuleContext, RuleDecision } from './types';

type Rule = typeof rules.$inferSelect;

export type { RuleContext, RuleDecision };

function values(value: string) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function readContext(field: string, context: RuleContext) {
  const [scope, key] = field.split('.');
  if (scope === 'document') return context.document[key as keyof RuleContext['document']];
  if (scope === 'request') return context.request[key as keyof RuleContext['request']];
  return undefined;
}

export function evaluateRule(rule: Rule, context: RuleContext): RuleDecision {
  const actual = readContext(rule.conditionField, context);
  const expected = values(rule.conditionValue);
  // Self-heal: if a rule was misconfigured with operator=equals/not_equals but multiple values,
  // treat it as an "in" / "not in" check. Without this, multi-value equals never matches.
  let effectiveOperator: string = rule.operator;
  if ((rule.operator === 'equals' || rule.operator === 'not_equals') && expected.length > 1) {
    effectiveOperator = rule.operator === 'equals' ? 'in' : 'not_in';
  }
  let matched = false;

  switch (effectiveOperator) {
    case 'equals':
      matched = String(actual).toLowerCase() === rule.conditionValue.toLowerCase();
      break;
    case 'not_equals':
      matched = String(actual).toLowerCase() !== rule.conditionValue.toLowerCase();
      break;
    case 'not_in': {
      const expectedLower = expected.map((value) => value.toLowerCase());
      const actualStr = String(actual ?? '').toLowerCase();
      matched = !expectedLower.includes(actualStr);
      break;
    }
    case 'in': {
      const expectedLower = expected.map((value) => value.toLowerCase());
      const isOperation = rule.conditionField === 'request.operation';
      const matchOne = (raw: unknown) => {
        const item = String(raw).toLowerCase();
        if (expectedLower.includes(item)) return true;
        if (isOperation) {
          // "read" chip matches "read.content", "read.excerpt", etc.
          return expectedLower.some((value) => item.startsWith(`${value}.`));
        }
        return false;
      };
      matched = Array.isArray(actual) ? actual.some(matchOne) : matchOne(actual);
      break;
    }
    case 'contains':
      matched = Array.isArray(actual)
        ? expected.some((item) => actual.map((value) => String(value).toLowerCase()).includes(item.toLowerCase()))
        : expected.some((item) => String(actual).toLowerCase().includes(item.toLowerCase()));
      break;
    case 'matches_glob':
      matched = globToRegex(rule.conditionValue).test(String(actual || ''));
      break;
    case 'greater_than':
      matched = Number(actual) > Number(rule.conditionValue);
      break;
    case 'outside_window':
      matched = isOutsideWindow(rule.conditionValue, context.request.time);
      break;
    case 'applies_to_all':
      matched = true;
      break;
    case 'matches_tag': {
      const tags = context.document.tags || [];
      const tag = context.document.sensitivity;
      const expectedLower = expected.map((value) => value.toLowerCase());
      matched =
        tags.some((value) => expectedLower.includes(String(value).toLowerCase())) ||
        (tag !== undefined && expectedLower.includes(String(tag).toLowerCase()));
      break;
    }
    case 'matches_path':
      matched = globToRegex(rule.conditionValue).test(String(context.document.path || ''));
      break;
  }

  return {
    matched,
    action: matched ? rule.action : 'no_match',
    severity: rule.severity,
    reason: matched
      ? `${rule.title} matched ${rule.conditionField} ${rule.operator} ${rule.conditionValue}`
      : `${rule.title} did not match`,
  };
}
