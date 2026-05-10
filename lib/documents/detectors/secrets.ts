import type { Finding } from '@/lib/utils/pii';

type SecretRule = { type: string; pattern: RegExp };

const secretRules: SecretRule[] = [
  { type: 'AWS access key', pattern: /\bAKIA[0-9A-Z]{16}\b/g },
  { type: 'AWS secret key', pattern: /\b(?<![A-Za-z0-9/+=])[A-Za-z0-9/+=]{40}(?![A-Za-z0-9/+=])\b/g },
  { type: 'GitHub token', pattern: /\bghp_[A-Za-z0-9]{36}\b/g },
  { type: 'GitHub fine-grained token', pattern: /\bgithub_pat_[A-Za-z0-9_]{60,}\b/g },
  { type: 'Slack token', pattern: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g },
  { type: 'Stripe key', pattern: /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{24,}\b/g },
  { type: 'OpenAI key', pattern: /\bsk-[A-Za-z0-9]{32,}\b/g },
  { type: 'Anthropic key', pattern: /\bsk-ant-[A-Za-z0-9-]{20,}\b/g },
  { type: 'Google service account', pattern: /\b"type":\s*"service_account"\b/g },
  { type: 'JWT', pattern: /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g },
  { type: 'Private key', pattern: /-----BEGIN (?:RSA|OPENSSH|EC|DSA|PGP|ENCRYPTED) PRIVATE KEY-----/g },
];

function pageOf(offset: number, pageOffsets: Array<[number, number]>): number {
  for (let i = 0; i < pageOffsets.length; i += 1) {
    const [start, end] = pageOffsets[i];
    if (offset >= start && offset < end) return i + 1;
  }
  return pageOffsets.length || 1;
}

export function runSecretDetectors(text: string, pageOffsets: Array<[number, number]>): Finding[] {
  const findings: Finding[] = [];
  for (const rule of secretRules) {
    rule.pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = rule.pattern.exec(text)) !== null) {
      findings.push({
        type: rule.type,
        offset: match.index,
        len: match[0].length,
        page: pageOf(match.index, pageOffsets),
      });
    }
  }
  return findings;
}
