import { and, desc, eq, gt } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { approvals, documentIndex, documents as documentsTable, rules as rulesTable } from '@/lib/db/schema';
import { parseTags } from '@/lib/documents/metadata';
import { mergeDecisions } from '@/lib/rules/merge';
import type { MergedDecision } from '@/lib/rules/merge';
import type { RuleContext } from '@/lib/rules/types';
import type { Finding } from '@/lib/utils/pii';

const APPROVAL_BYPASS_WINDOW_MS = 10 * 60 * 1000;

export type EvaluateInput = {
  userId: number;
  vaultId: number;
  documentId?: number;
  documentName?: string;
  documentPath?: string;
  documentTag?: string;
  operation: string;
  count?: number;
  time?: Date;
  agentKeyId?: number;
};

export type EvaluatedContext = {
  decision: MergedDecision;
  context: RuleContext;
  index: {
    text: string;
    pageOffsets: Array<[number, number]>;
    findings: Finding[];
    detectedTypes: string[];
    inferredSensitivity: string | null;
    inferredTags: string[];
  } | null;
};

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export async function loadDocumentIndex(documentId: number) {
  const db = getDb();
  const row = await db.select().from(documentIndex).where(eq(documentIndex.documentId, documentId)).then((__r) => __r[0]);
  if (!row) return null;
  const findings = parseJson<Finding[]>(row.detectedData, []);
  const pageOffsets = parseJson<Array<[number, number]>>(row.pageOffsets, []);
  return {
    text: row.extractedText,
    pageOffsets,
    findings,
    detectedTypes: Array.from(new Set(findings.map((finding) => finding.type))),
    inferredSensitivity: row.inferredSensitivity ?? null,
    inferredTags: parseJson<string[]>(row.inferredTags, []),
  };
}

export async function evaluateForRequest(input: EvaluateInput): Promise<EvaluatedContext> {
  const db = getDb();

  const matchingRules = await db
    .select()
    .from(rulesTable)
    .where(
      and(
        eq(rulesTable.userId, input.userId),
        eq(rulesTable.vaultId, input.vaultId),
      ),
    )
    ;

  const index = input.documentId ? await loadDocumentIndex(input.documentId) : null;

  let manualSensitivity: string | null = null;
  let manualTags: string[] = [];
  if (input.documentId) {
    const docRow = await db
      .select({ sensitivity: documentsTable.sensitivity, tag: documentsTable.tag, tags: documentsTable.tags })
      .from(documentsTable)
      .where(eq(documentsTable.id, input.documentId))
      .then((__r) => __r[0]);
    if (docRow) {
      manualSensitivity = docRow.sensitivity ?? null;
      manualTags = parseTags(docRow.tags);
      if (!manualSensitivity && docRow.tag) manualSensitivity = docRow.tag;
    }
  }

  const sensitivity = manualSensitivity || input.documentTag || index?.inferredSensitivity || undefined;
  const tags = Array.from(
    new Set([...manualTags, ...(index?.inferredTags ?? []), ...(sensitivity ? [sensitivity] : [])]),
  );

  const context: RuleContext = {
    document: {
      sensitivity,
      tags,
      path: input.documentPath,
      name: input.documentName,
      content: index?.text ?? '',
      detectedData: index?.detectedTypes ?? [],
    },
    request: {
      operation: input.operation,
      count: input.count,
      time: input.time ?? new Date(),
    },
  };

  const decision = mergeDecisions(matchingRules, context);

  if (decision.outcome === 'require_approval' && input.agentKeyId && input.documentId) {
    let bypassForever = false;
    let bypassSeconds = APPROVAL_BYPASS_WINDOW_MS / 1000;
    let any = false;
    for (const ruleId of decision.appliedRuleIds) {
      const rule = matchingRules.find((r) => r.id === ruleId);
      if (!rule || rule.action !== 'require_approval') continue;
      const cfg = parseJson<Record<string, unknown>>(rule.config, {});
      if (cfg.approvalBypassForever) {
        if (!any) bypassForever = true;
        any = true;
        continue;
      }
      const seconds = Number(cfg.approvalBypassSeconds);
      if (Number.isFinite(seconds) && seconds >= 0) {
        bypassSeconds = any ? Math.min(bypassSeconds, seconds) : seconds;
        bypassForever = false;
      }
      any = true;
    }

    if (bypassSeconds > 0 || bypassForever) {
      const conditions = [
        eq(approvals.agentKeyId, input.agentKeyId),
        eq(approvals.documentId, input.documentId),
        eq(approvals.operation, input.operation),
        eq(approvals.status, 'approved'),
      ];
      if (!bypassForever) {
        const since = new Date(Date.now() - bypassSeconds * 1000);
        conditions.push(gt(approvals.decidedAt, since));
      }
      const approved = await db
        .select()
        .from(approvals)
        .where(and(...conditions))
        .orderBy(desc(approvals.decidedAt))
        .then((__r) => __r[0]);
      if (approved) {
        decision.outcome = 'allow';
        decision.reasons.push({ ruleId: -1, ruleTitle: `Approval #${approved.id}`, action: 'approved_bypass' });
      }
    }
  }

  return { decision, context, index };
}
