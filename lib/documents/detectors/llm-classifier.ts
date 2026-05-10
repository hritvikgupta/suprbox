const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

export type ClassifyResult = {
  sensitivity: 'Internal' | 'Confidential' | 'Restricted';
  tags: string[];
};

const SYSTEM_PROMPT = [
  'You classify documents for a data governance platform.',
  'Output JSON with: sensitivity (one of Internal, Confidential, Restricted) and tags (array of short strings).',
  'Restricted = HR/payroll/health/legal-privileged. Confidential = financial, customer data, internal strategy. Internal = everyday operational docs.',
  'Be conservative: when in doubt about real PII, prefer Restricted.',
].join(' ');

export async function classifyDocumentWithLlm(text: string): Promise<ClassifyResult | null> {
  if (!ANTHROPIC_API_KEY || !text) return null;
  const sample = text.slice(0, 4000);
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 200,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: `Classify this document. Respond with JSON only. Document:\n\n${sample}`,
          },
        ],
      }),
    });
    if (!response.ok) return null;
    const json = (await response.json()) as { content: Array<{ type: string; text: string }> };
    const textBlock = json.content.find((block) => block.type === 'text');
    if (!textBlock) return null;
    const match = textBlock.text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]) as Partial<ClassifyResult>;
    if (parsed.sensitivity && ['Internal', 'Confidential', 'Restricted'].includes(parsed.sensitivity)) {
      return {
        sensitivity: parsed.sensitivity,
        tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 8).map(String) : [],
      };
    }
    return null;
  } catch {
    return null;
  }
}
