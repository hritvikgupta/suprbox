import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { rules } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { parsePatchRulePayload } from '@/lib/validation/rules';

type RouteContext = { params: Promise<{ id: string }> };

async function loadOwnedRule(userId: number, id: number) {
  return getDb()
    .select()
    .from(rules)
    .where(and(eq(rules.id, id), eq(rules.userId, userId)))
    .then((__r) => __r[0]);
}

export async function GET(_req: Request, ctx: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const ruleId = Number(id);
  if (!Number.isInteger(ruleId)) return NextResponse.json({ error: 'Invalid rule id' }, { status: 400 });
  const rule = await loadOwnedRule(user.id, ruleId);
  if (!rule) return NextResponse.json({ error: 'Rule not found' }, { status: 404 });
  return NextResponse.json(rule);
}

export async function PATCH(request: Request, ctx: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const ruleId = Number(id);
  if (!Number.isInteger(ruleId)) return NextResponse.json({ error: 'Invalid rule id' }, { status: 400 });

  const existing = await loadOwnedRule(user.id, ruleId);
  if (!existing) return NextResponse.json({ error: 'Rule not found' }, { status: 404 });

  const body = await request.json().catch(() => null);
  const result = parsePatchRulePayload(body);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  const patch = result.data;

  const update: Record<string, unknown> = {};
  if (patch.title !== undefined) update.title = patch.title;
  if (patch.active !== undefined) update.active = patch.active;
  if (patch.ruleType !== undefined) update.ruleType = patch.ruleType;
  if (patch.conditionField !== undefined) update.conditionField = patch.conditionField;
  if (patch.operator !== undefined) update.operator = patch.operator;
  if (patch.conditionValue !== undefined) update.conditionValue = patch.conditionValue;
  if (patch.action !== undefined) update.action = patch.action;
  if (patch.severity !== undefined) update.severity = patch.severity;
  if (patch.config !== undefined) update.config = JSON.stringify(patch.config);
  if (patch.icon !== undefined) update.icon = patch.icon;
  if (patch.color !== undefined) update.color = patch.color;
  if (patch.description !== undefined) update.description = patch.description;

  if (Object.keys(update).length === 0) {
    return NextResponse.json(existing);
  }

  const [updated] = await getDb()
    .update(rules)
    .set(update)
    .where(and(eq(rules.id, ruleId), eq(rules.userId, user.id)))
    .returning();

  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, ctx: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await ctx.params;
  const ruleId = Number(id);
  if (!Number.isInteger(ruleId)) return NextResponse.json({ error: 'Invalid rule id' }, { status: 400 });

  const existing = await loadOwnedRule(user.id, ruleId);
  if (!existing) return NextResponse.json({ error: 'Rule not found' }, { status: 404 });

  await getDb()
    .delete(rules)
    .where(and(eq(rules.id, ruleId), eq(rules.userId, user.id)));

  return NextResponse.json({ ok: true });
}
