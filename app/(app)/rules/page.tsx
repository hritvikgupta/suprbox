import { getDb } from '@/lib/db';
import { rules, vaults } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { and, eq, isNull } from 'drizzle-orm';
import RulesClient from './client';

export default async function RulesPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const userRules = await getDb().select().from(rules).where(and(eq(rules.userId, user.id), isNull(rules.vaultId))).all();
  const userVaults = await getDb().select().from(vaults).where(eq(vaults.userId, user.id)).all();

  return <RulesClient initialRules={userRules} userVaults={userVaults} />;
}
