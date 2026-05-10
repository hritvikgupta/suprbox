import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { userSettings } from '@/lib/db/schema';

const PREFS_KEY = 'preferences';

export type UserPreferences = {
  encryption: boolean;
  accessNotifications: boolean;
  auditRetentionMonths: number;
  humanApprovalRestricted: boolean;
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  encryption: true,
  accessNotifications: true,
  auditRetentionMonths: 12,
  humanApprovalRestricted: true,
};

function coerce(raw: unknown): UserPreferences {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Partial<UserPreferences>;
  const months = Number(v.auditRetentionMonths);
  return {
    encryption: typeof v.encryption === 'boolean' ? v.encryption : DEFAULT_PREFERENCES.encryption,
    accessNotifications:
      typeof v.accessNotifications === 'boolean' ? v.accessNotifications : DEFAULT_PREFERENCES.accessNotifications,
    auditRetentionMonths:
      Number.isFinite(months) && months > 0 ? Math.min(60, Math.floor(months)) : DEFAULT_PREFERENCES.auditRetentionMonths,
    humanApprovalRestricted:
      typeof v.humanApprovalRestricted === 'boolean' ? v.humanApprovalRestricted : DEFAULT_PREFERENCES.humanApprovalRestricted,
  };
}

export async function getPreferences(userId: number): Promise<UserPreferences> {
  const row = await getDb()
    .select()
    .from(userSettings)
    .where(and(eq(userSettings.userId, userId), eq(userSettings.key, PREFS_KEY)))
    .then((__r) => __r[0]);
  if (!row) return { ...DEFAULT_PREFERENCES };
  try {
    return coerce(JSON.parse(row.value));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export async function updatePreferences(userId: number, patch: Partial<UserPreferences>): Promise<UserPreferences> {
  const current = await getPreferences(userId);
  const next = coerce({ ...current, ...patch });
  const value = JSON.stringify(next);
  const db = getDb();
  const existing = await db
    .select()
    .from(userSettings)
    .where(and(eq(userSettings.userId, userId), eq(userSettings.key, PREFS_KEY)))
    .then((__r) => __r[0]);
  if (existing) {
    await db.update(userSettings).set({ value, updatedAt: new Date() }).where(eq(userSettings.id, existing.id));
  } else {
    await db.insert(userSettings).values({ userId, key: PREFS_KEY, value });
  }
  return next;
}
