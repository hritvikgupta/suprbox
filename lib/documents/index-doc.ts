import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { documentIndex } from '@/lib/db/schema';
import { extractText } from './extract';
import { runAllDetectors } from './detectors';
import { classifyDocumentWithLlm } from './detectors/llm-classifier';
import { uniqueTypes } from '@/lib/utils/pii';

export type IndexDocumentInput = {
  documentId: number;
  buffer: Buffer;
  mimeType: string;
  filename: string;
};

const sensitiveTypes = new Set(['SSN', 'Credit card', 'API key', 'AWS access key', 'AWS secret key', 'GitHub token', 'Stripe key', 'OpenAI key', 'Anthropic key', 'Private key', 'JWT']);
const confidentialTypes = new Set(['Email', 'Phone', 'IBAN', 'Person', 'Address', 'IP address']);

function inferSensitivityFromTypes(detectedTypes: string[]): 'Internal' | 'Confidential' | 'Restricted' {
  if (detectedTypes.some((type) => sensitiveTypes.has(type))) return 'Restricted';
  if (detectedTypes.some((type) => confidentialTypes.has(type))) return 'Confidential';
  return 'Internal';
}

export async function indexDocument(input: IndexDocumentInput) {
  const extraction = await extractText(input.buffer, input.mimeType, input.filename);
  const findings = await runAllDetectors(extraction.text, extraction.pageOffsets);
  const detectedTypes = uniqueTypes(findings);
  let inferredSensitivity = inferSensitivityFromTypes(detectedTypes);
  let inferredTags: string[] = [];

  if (extraction.text && process.env.ANTHROPIC_API_KEY) {
    const llm = await classifyDocumentWithLlm(extraction.text);
    if (llm) {
      const ranked: Record<typeof llm.sensitivity, number> = { Internal: 0, Confidential: 1, Restricted: 2 };
      if (ranked[llm.sensitivity] > ranked[inferredSensitivity]) inferredSensitivity = llm.sensitivity;
      inferredTags = llm.tags;
    }
  }

  const db = getDb();
  const existing = await db
    .select()
    .from(documentIndex)
    .where(eq(documentIndex.documentId, input.documentId))
    .then((__r) => __r[0]);

  const row = {
    documentId: input.documentId,
    extractedText: extraction.text,
    pageOffsets: JSON.stringify(extraction.pageOffsets),
    detectedData: JSON.stringify(findings),
    inferredSensitivity,
    inferredTags: JSON.stringify(inferredTags),
    indexedAt: new Date(),
  };

  if (existing) {
    await db.update(documentIndex).set(row).where(eq(documentIndex.documentId, input.documentId));
  } else {
    await db.insert(documentIndex).values(row);
  }

  return {
    extracted: extraction.supported,
    findings,
    detectedTypes,
    inferredSensitivity,
    inferredTags,
    pageOffsets: extraction.pageOffsets,
  };
}
