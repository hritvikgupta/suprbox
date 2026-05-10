import { notFound } from 'next/navigation';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { rules } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import RuleBuilderPage from '@/app/(app)/rules/new/client';

type Params = { params: Promise<{ id: string }> };

export default async function EditRulePage({ params }: Params) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { id } = await params;
  const ruleId = Number(id);
  if (!Number.isInteger(ruleId)) notFound();

  const rule = await getDb()
    .select()
    .from(rules)
    .where(and(eq(rules.id, ruleId), eq(rules.userId, user.id)))
    .then((__r) => __r[0]);

  if (!rule) notFound();

  return <RuleBuilderPage initialRule={rule} />;
}
