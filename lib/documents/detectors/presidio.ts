import type { Finding } from '@/lib/utils/pii';

const PRESIDIO_URL = process.env.PRESIDIO_URL;

type PresidioResult = {
  entity_type: string;
  start: number;
  end: number;
  score: number;
};

function pageOf(offset: number, pageOffsets: Array<[number, number]>): number {
  for (let i = 0; i < pageOffsets.length; i += 1) {
    const [start, end] = pageOffsets[i];
    if (offset >= start && offset < end) return i + 1;
  }
  return pageOffsets.length || 1;
}

const ENTITY_LABELS: Record<string, string> = {
  PERSON: 'Person',
  LOCATION: 'Address',
  PHONE_NUMBER: 'Phone',
  EMAIL_ADDRESS: 'Email',
  CREDIT_CARD: 'Credit card',
  IBAN_CODE: 'IBAN',
  US_SSN: 'SSN',
  IP_ADDRESS: 'IP address',
};

export async function runPresidioDetector(text: string, pageOffsets: Array<[number, number]>): Promise<Finding[]> {
  if (!PRESIDIO_URL || !text) return [];
  try {
    const response = await fetch(`${PRESIDIO_URL.replace(/\/$/, '')}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language: 'en' }),
    });
    if (!response.ok) return [];
    const results = (await response.json()) as PresidioResult[];
    return results.map((row) => ({
      type: ENTITY_LABELS[row.entity_type] ?? row.entity_type,
      offset: row.start,
      len: row.end - row.start,
      page: pageOf(row.start, pageOffsets),
    }));
  } catch {
    return [];
  }
}
