import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { rules, vaults } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { actionLabel, fieldLabel, operatorLabel } from '@/lib/rules/labels';
import { parseCreateRulePayload } from '@/lib/validation/rules';

function fallbackDescription(input: {
  action: string;
  conditionField: string;
  operator: string;
  conditionValue: string;
  severity: string;
}): string {
  return `${actionLabel(input.action)} when ${fieldLabel(input.conditionField)} ${operatorLabel(input.operator)}: ${input.conditionValue}. Severity: ${input.severity}.`;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const data = await getDb().select().from(rules).where(eq(rules.userId, user.id));
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const result = parseCreateRulePayload(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  const input = result.data;
  const db = getDb();

  if (input.vaultId !== null) {
    const vault = await db
      .select({ id: vaults.id })
      .from(vaults)
      .where(and(eq(vaults.id, input.vaultId), eq(vaults.userId, user.id)))
      .then((__r) => __r[0]);

    if (!vault) {
      return NextResponse.json({ error: 'Vault not found' }, { status: 404 });
    }
  }

  if (input.sourceRuleId) {
    const sourceRule = await db
      .select()
      .from(rules)
      .where(and(eq(rules.id, input.sourceRuleId), eq(rules.userId, user.id)))
      .then((__r) => __r[0]);

    if (!sourceRule) {
      return NextResponse.json({ error: 'Rule not found' }, { status: 404 });
    }

    const [created] = await db
      .insert(rules)
      .values({
        userId: user.id,
        vaultId: input.vaultId,
        title: sourceRule.title,
        description: sourceRule.description,
        ruleType: sourceRule.ruleType,
        conditionField: sourceRule.conditionField,
        operator: sourceRule.operator,
        conditionValue: sourceRule.conditionValue,
        action: sourceRule.action,
        severity: sourceRule.severity,
        config: sourceRule.config,
        icon: sourceRule.icon,
        color: sourceRule.color,
        active: input.active,
        hits: 0,
      })
      .returning();

    return NextResponse.json(created, { status: 201 });
  }

  const description = input.description || fallbackDescription(input);

  const [created] = await db
    .insert(rules)
    .values({
      userId: user.id,
      vaultId: input.vaultId,
      title: input.title,
      description,
      ruleType: input.ruleType,
      conditionField: input.conditionField,
      operator: input.operator,
      conditionValue: input.conditionValue,
      action: input.action,
      severity: input.severity,
      config: JSON.stringify(input.config),
      icon: input.icon,
      color: input.color,
      active: input.active,
      hits: 0,
    })
    .returning();

  return NextResponse.json(created, { status: 201 });
}
