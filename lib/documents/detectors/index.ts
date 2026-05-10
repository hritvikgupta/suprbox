import type { Finding } from '@/lib/utils/pii';
import { runRegexDetectors } from './regex';
import { runSecretDetectors } from './secrets';
import { runPresidioDetector } from './presidio';

export type DetectorFn = (
  text: string,
  pageOffsets: Array<[number, number]>,
) => Finding[] | Promise<Finding[]>;

export const registeredDetectors: DetectorFn[] = [
  runRegexDetectors,
  runSecretDetectors,
  runPresidioDetector,
];

export async function runAllDetectors(text: string, pageOffsets: Array<[number, number]>): Promise<Finding[]> {
  if (!text) return [];
  const results = await Promise.all(registeredDetectors.map((detector) => Promise.resolve(detector(text, pageOffsets))));
  const flattened = results.flat();
  return dedupe(flattened);
}

function dedupe(findings: Finding[]): Finding[] {
  const seen = new Set<string>();
  const out: Finding[] = [];
  for (const finding of findings) {
    const key = `${finding.type}:${finding.offset}:${finding.len}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(finding);
  }
  return out;
}
