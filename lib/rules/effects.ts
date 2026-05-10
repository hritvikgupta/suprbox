import { sliceByPages } from '@/lib/documents/extract';
import { filterFindings, redactByOffsets } from '@/lib/utils/pii';
import type { Finding } from '@/lib/utils/pii';
import type { MergedDecision } from './merge';

export type DocumentBundle = {
  text: string;
  pageOffsets: Array<[number, number]>;
  findings: Finding[];
};

export type ShapedResponse = {
  text: string;
  truncatedPages: number | null;
  redactedTypes: string[];
  watermarkApplied: boolean;
};

function applyWatermark(text: string, agentId: string): string {
  const banner = `\n\n---\nReleased to ${agentId} at ${new Date().toISOString()}\n---\n`;
  return text + banner;
}

export function applyDecisionToContent(
  bundle: DocumentBundle,
  decision: MergedDecision,
  agentId: string,
): ShapedResponse {
  let text = bundle.text;
  let truncatedPages: number | null = null;

  if (decision.capabilities.read === 'excerpt' && decision.capabilities.maxPages) {
    text = sliceByPages(text, bundle.pageOffsets, decision.capabilities.maxPages);
    truncatedPages = decision.capabilities.maxPages;
  }

  let redactedTypes: string[] = [];
  if (decision.capabilities.redactTypes.length > 0) {
    const filtered = filterFindings(bundle.findings, decision.capabilities.redactTypes);
    if (filtered.length > 0) {
      const offsetCorrected = filtered.filter((finding) => finding.offset < text.length);
      text = redactByOffsets(text, offsetCorrected);
      redactedTypes = Array.from(new Set(filtered.map((finding) => finding.type)));
    }
  }

  if (decision.capabilities.watermark) {
    text = applyWatermark(text, agentId);
  }

  return {
    text,
    truncatedPages,
    redactedTypes,
    watermarkApplied: decision.capabilities.watermark,
  };
}
