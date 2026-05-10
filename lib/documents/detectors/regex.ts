import type { Finding } from '@/lib/utils/pii';

type DetectorRule = { type: string; pattern: RegExp };

const detectors: DetectorRule[] = [
  { type: 'SSN', pattern: /\b\d{3}-\d{2}-\d{4}\b/g },
  { type: 'Credit card', pattern: /\b(?:\d[ -]*?){13,16}\b/g },
  { type: 'Email', pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { type: 'Phone', pattern: /\b(?:\+?\d{1,3}[ .-]?)?\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}\b/g },
  { type: 'IBAN', pattern: /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g },
  { type: 'API key', pattern: /\b(?:sk|pk|api|secret)[_-][A-Za-z0-9]{16,}\b/gi },
  { type: 'AWS access key', pattern: /\bAKIA[0-9A-Z]{16}\b/g },
];

function pageOf(offset: number, pageOffsets: Array<[number, number]>): number {
  for (let i = 0; i < pageOffsets.length; i += 1) {
    const [start, end] = pageOffsets[i];
    if (offset >= start && offset < end) return i + 1;
  }
  return pageOffsets.length || 1;
}

function isLikelyCreditCard(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = digits.charCodeAt(i) - 48;
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function runRegexDetectors(text: string, pageOffsets: Array<[number, number]>): Finding[] {
  const findings: Finding[] = [];
  for (const detector of detectors) {
    detector.pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = detector.pattern.exec(text)) !== null) {
      if (detector.type === 'Credit card' && !isLikelyCreditCard(match[0])) continue;
      findings.push({
        type: detector.type,
        offset: match.index,
        len: match[0].length,
        page: pageOf(match.index, pageOffsets),
      });
    }
  }
  return findings;
}
