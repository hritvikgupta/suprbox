export type Finding = {
  type: string;
  offset: number;
  len: number;
  page?: number;
};

export function redactByOffsets(text: string, findings: Finding[]): string {
  if (findings.length === 0) return text;
  const sorted = [...findings].sort((a, b) => a.offset - b.offset);
  const parts: string[] = [];
  let cursor = 0;
  for (const finding of sorted) {
    if (finding.offset < cursor) continue;
    parts.push(text.slice(cursor, finding.offset));
    parts.push(`[REDACTED:${finding.type}]`);
    cursor = finding.offset + finding.len;
  }
  parts.push(text.slice(cursor));
  return parts.join('');
}

export function filterFindings(findings: Finding[], allowed: string[]): Finding[] {
  if (allowed.length === 0) return [];
  const set = new Set(allowed.map((value) => value.toLowerCase()));
  return findings.filter((finding) => set.has(finding.type.toLowerCase()));
}

export function uniqueTypes(findings: Finding[]): string[] {
  return Array.from(new Set(findings.map((finding) => finding.type)));
}
