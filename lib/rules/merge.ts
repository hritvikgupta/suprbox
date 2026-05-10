import type { rules } from '@/lib/db/schema';
import { evaluateRule } from './evaluate';
import type { RuleContext } from './types';

type Rule = typeof rules.$inferSelect;

export type ReadCapability = 'metadata' | 'content' | 'excerpt' | null;

export type MergedDecision = {
  outcome: 'allow' | 'deny' | 'require_approval' | 'throttle';
  reasons: Array<{ ruleId: number; ruleTitle: string; action: string }>;
  capabilities: {
    read: ReadCapability;
    maxPages: number | null;
    noDownload: boolean;
    noRawBytes: boolean;
    watermark: boolean;
    redactTypes: string[];
    leaseSeconds: number | null;
    rateLimitPerHour: number | null;
  };
  appliedRuleIds: number[];
  rateLimitRuleIds: number[];
};

const capabilityRank: Record<NonNullable<ReadCapability>, number> = {
  metadata: 0,
  excerpt: 1,
  content: 2,
};

function parseConfig(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function mergeRead(prev: ReadCapability, next: NonNullable<ReadCapability>): ReadCapability {
  if (prev === null) return next;
  return capabilityRank[next] < capabilityRank[prev] ? next : prev;
}

function unionRedacts(prev: string[], next: string[]): string[] {
  const set = new Set([...prev, ...next]);
  return Array.from(set);
}

export function mergeDecisions(rulesList: Rule[], context: RuleContext): MergedDecision {
  const merged: MergedDecision = {
    outcome: 'allow',
    reasons: [],
    capabilities: {
      read: null,
      maxPages: null,
      noDownload: false,
      noRawBytes: false,
      watermark: false,
      redactTypes: [],
      leaseSeconds: null,
      rateLimitPerHour: null,
    },
    appliedRuleIds: [],
    rateLimitRuleIds: [],
  };

  let denied = false;
  let requiresApproval = false;
  let throttled = false;

  for (const rule of rulesList) {
    if (!rule.active) continue;

    // Rate-limit rules don't have a match condition — they always apply to set a ceiling
    // for the vault. The route compares actual recent reads to this ceiling.
    if (rule.ruleType === 'rate-limit') {
      const limit = Number(rule.conditionValue);
      if (Number.isFinite(limit)) {
        merged.capabilities.rateLimitPerHour =
          merged.capabilities.rateLimitPerHour === null
            ? limit
            : Math.min(merged.capabilities.rateLimitPerHour, limit);
      }
      // Track separately so the route can credit a hit only when throttling actually fires.
      merged.rateLimitRuleIds.push(rule.id);
      merged.reasons.push({ ruleId: rule.id, ruleTitle: rule.title, action: rule.action });
      continue;
    }

    const decision = evaluateRule(rule, context);
    if (!decision.matched) continue;
    merged.appliedRuleIds.push(rule.id);
    merged.reasons.push({ ruleId: rule.id, ruleTitle: rule.title, action: rule.action });

    const config = parseConfig(rule.config);

    switch (rule.action) {
      case 'deny':
      case 'block_alert':
        denied = true;
        break;
      case 'require_approval':
        requiresApproval = true;
        break;
      case 'throttle':
        throttled = true;
        if (typeof config.rateLimitPerHour === 'number') {
          merged.capabilities.rateLimitPerHour = config.rateLimitPerHour;
        } else {
          const limit = Number(rule.conditionValue);
          if (Number.isFinite(limit)) merged.capabilities.rateLimitPerHour = limit;
        }
        break;
      case 'redact_then_allow': {
        const types = (config.redactTypes as string[] | undefined) ?? rule.conditionValue.split(',').map((t) => t.trim()).filter(Boolean);
        merged.capabilities.redactTypes = unionRedacts(merged.capabilities.redactTypes, types);
        break;
      }
      case 'enforce_capability': {
        if (rule.ruleType === 'read-scope') {
          const cap = (config.capability as NonNullable<ReadCapability>) || 'content';
          merged.capabilities.read = mergeRead(merged.capabilities.read, cap);
          if (cap === 'excerpt') {
            const max = Number(config.maxPages) || 1;
            merged.capabilities.maxPages =
              merged.capabilities.maxPages === null ? max : Math.min(merged.capabilities.maxPages, max);
          }
        } else if (rule.ruleType === 'copy-protection') {
          if (config.noDownload) merged.capabilities.noDownload = true;
          if (config.noRawBytes) merged.capabilities.noRawBytes = true;
          if (config.watermark) merged.capabilities.watermark = true;
        }
        break;
      }
      case 'enforce_lease': {
        const ttl = Number(config.ttlSeconds) || 0;
        if (ttl > 0) {
          merged.capabilities.leaseSeconds =
            merged.capabilities.leaseSeconds === null ? ttl : Math.min(merged.capabilities.leaseSeconds, ttl);
        }
        break;
      }
      case 'allow_audit':
      case 'allow_alert':
        break;
    }
  }

  if (denied) merged.outcome = 'deny';
  else if (requiresApproval) merged.outcome = 'require_approval';
  else if (throttled) merged.outcome = 'throttle';
  else merged.outcome = 'allow';

  return merged;
}
