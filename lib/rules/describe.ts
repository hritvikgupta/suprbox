import { actionMeta } from './labels';
import type { Action, RuleType, ScopeMode } from './types';

export type PolicyExpressionInput = {
  type: RuleType;
  action: Action;
  conditionValue: string;
  config: Record<string, unknown>;
  scopeMode: ScopeMode;
};

export function formatPolicyExpression({ type, action, conditionValue, config, scopeMode }: PolicyExpressionInput): string {
  switch (type) {
    case 'classification':
      return `WHEN sensitivity IN [${conditionValue || '...'}]\nAPPLY ${actionMeta[action].label}`;
    case 'data-detector':
      return `WHEN detected_data CONTAINS [${conditionValue || '...'}]\nAPPLY ${actionMeta[action].label}${
        action === 'redact_then_allow' ? `\nREDACT [${((config.redactTypes as string[]) || []).join(', ')}]` : ''
      }`;
    case 'path-pattern': {
      const phrases = conditionValue
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
      const list = phrases.length ? phrases.map((p) => `"${p}"`).join(', ') : '...';
      return `WHEN document_text CONTAINS [${list}]\nAPPLY ${actionMeta[action].label}`;
    }
    case 'operation':
      return `WHEN operation IN [${conditionValue || '...'}]\nAPPLY ${actionMeta[action].label}`;
    case 'rate-limit':
      return `WHEN vault_reads > ${conditionValue}/hour\nAPPLY ${actionMeta[action].label}`;
    case 'time-window':
      return `WHEN time OUTSIDE "${conditionValue}"\nAPPLY ${actionMeta[action].label}`;
    case 'read-scope': {
      const cap = (config.capability as string) || 'content';
      const capExtra = cap === 'excerpt' ? ` (max ${config.maxPages} pages)` : '';
      const scopeText = scopeMode === 'all' ? 'ALL_DOCS' : `TAGS [${conditionValue}]`;
      return `WHEN scope = ${scopeText}\nGRANT capability = ${cap}${capExtra}`;
    }
    case 'copy-protection': {
      const flags: string[] = [];
      if (config.noDownload) flags.push('NO_DOWNLOAD');
      if (config.noRawBytes) flags.push('NO_RAW_BYTES');
      if (config.watermark) flags.push('WATERMARK');
      const scopeText =
        scopeMode === 'all' ? 'ALL_DOCS' : scopeMode === 'tag' ? `TAGS [${conditionValue}]` : `PATH "${conditionValue}"`;
      return `WHEN scope = ${scopeText}\nENFORCE [${flags.join(', ') || '...'}]`;
    }
    case 'session-ttl': {
      const scopeText = scopeMode === 'all' ? 'ALL_DOCS' : `TAGS [${conditionValue}]`;
      return `WHEN scope = ${scopeText}\nLEASE ttl = ${config.ttlSeconds}s`;
    }
  }
}

export type DescribeInput = {
  type: RuleType;
  action: Action;
  conditionValue: string;
  config: Record<string, unknown>;
  scopeMode: ScopeMode;
};

function splitValues(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function describeRule({ type, action, conditionValue, config, scopeMode }: DescribeInput): string {
  switch (type) {
    case 'classification':
      return `${actionMeta[action].label} when document sensitivity is ${conditionValue || 'selected levels'}.`;
    case 'data-detector':
      if (action === 'redact_then_allow') {
        const types = (config.redactTypes as string[] | undefined) ?? splitValues(conditionValue);
        return `Redact ${types.join(', ') || 'selected data types'} from agent responses before returning.`;
      }
      return `${actionMeta[action].label} when document contains ${conditionValue || 'selected data types'}.`;
    case 'path-pattern': {
      const phrases = conditionValue
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
      if (phrases.length === 0) return `${actionMeta[action].label} when document text contains any flagged phrase.`;
      return `${actionMeta[action].label} when document text contains: ${phrases.join(', ')}.`;
    }
    case 'operation':
      return `${actionMeta[action].label} when agent attempts ${conditionValue || 'selected operations'}.`;
    case 'rate-limit':
      return `Throttle this vault when it exceeds ${conditionValue || '0'} reads per hour across all agents.`;
    case 'time-window':
      return `${actionMeta[action].label} for any agent request outside ${conditionValue}.`;
    case 'read-scope': {
      const cap = (config.capability as string) || 'content';
      const capText =
        cap === 'metadata'
          ? 'metadata only'
          : cap === 'content'
            ? 'full content'
            : `excerpts up to ${(config.maxPages as number) || 1} pages`;
      const scope =
        scopeMode === 'all' ? 'all documents in this vault' : `documents tagged ${conditionValue || 'selected tags'}`;
      return `Return ${capText} to agents for ${scope}.`;
    }
    case 'copy-protection': {
      const flags: string[] = [];
      if (config.noDownload) flags.push('block downloads');
      if (config.noRawBytes) flags.push('strip raw bytes');
      if (config.watermark) flags.push('add watermark');
      const scope =
        scopeMode === 'all'
          ? 'all documents'
          : scopeMode === 'tag'
            ? `documents tagged ${conditionValue || 'selected tags'}`
            : `paths matching ${conditionValue || 'selected pattern'}`;
      return `${flags.join(', ') || 'No protections selected'} for ${scope}.`;
    }
    case 'session-ttl': {
      const seconds = Number(config.ttlSeconds) || 0;
      const minutes = Math.round(seconds / 60);
      const scope =
        scopeMode === 'all' ? 'all documents' : `documents tagged ${conditionValue || 'selected tags'}`;
      return `Expire agent leases after ${minutes} minute${minutes === 1 ? '' : 's'} for ${scope}.`;
    }
  }
}
