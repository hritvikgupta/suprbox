import { and, eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { documents, userSettings } from '@/lib/db/schema';

const SENSITIVITY_KEY = 'sensitivity_levels';
export const DEFAULT_SENSITIVITY_LEVELS = ['Internal', 'Confidential', 'Restricted'];

export const TAG_TO_CLASS: Record<string, string> = {
  Internal: 'tag-internal',
  Confidential: 'tag-confidential',
  Restricted: 'tag-restricted',
};

export function tagClassFor(sensitivity: string | null | undefined): string {
  return TAG_TO_CLASS[sensitivity ?? ''] || 'tag-internal';
}

export function iconForMime(mimeType: string): string {
  if (mimeType.startsWith('image/')) return 'Image';
  if (mimeType.includes('spreadsheet') || mimeType === 'text/csv') return 'FileSpreadsheet';
  if (mimeType === 'application/pdf') return 'FileText';
  if (mimeType.startsWith('text/')) return 'FileText';
  return 'File';
}

export function parseTags(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((v) => String(v).trim()).filter(Boolean);
  } catch {
    return [];
  }
}

export async function getSensitivityLevels(userId: number): Promise<string[]> {
  const row = await getDb()
    .select()
    .from(userSettings)
    .where(and(eq(userSettings.userId, userId), eq(userSettings.key, SENSITIVITY_KEY)))
    .then((__r) => __r[0]);
  if (!row) return [...DEFAULT_SENSITIVITY_LEVELS];
  try {
    const parsed = JSON.parse(row.value);
    if (!Array.isArray(parsed) || parsed.length === 0) return [...DEFAULT_SENSITIVITY_LEVELS];
    return parsed.map((v) => String(v));
  } catch {
    return [...DEFAULT_SENSITIVITY_LEVELS];
  }
}

export async function setSensitivityLevels(userId: number, levels: string[]): Promise<void> {
  const cleaned = Array.from(new Set(levels.map((v) => v.trim()).filter(Boolean)));
  const value = JSON.stringify(cleaned);
  const db = getDb();
  const existing = await db
    .select()
    .from(userSettings)
    .where(and(eq(userSettings.userId, userId), eq(userSettings.key, SENSITIVITY_KEY)))
    .then((__r) => __r[0]);
  if (existing) {
    await db.update(userSettings).set({ value, updatedAt: new Date() }).where(eq(userSettings.id, existing.id));
  } else {
    await db.insert(userSettings).values({ userId, key: SENSITIVITY_KEY, value });
  }
}

export async function addSensitivityLevel(userId: number, level: string): Promise<string[]> {
  const current = await getSensitivityLevels(userId);
  if (!current.includes(level)) {
    const next = [...current, level];
    await setSensitivityLevels(userId, next);
    return next;
  }
  return current;
}

export async function getDistinctTags(userId: number): Promise<string[]> {
  const rows = await getDb().select({ tags: documents.tags }).from(documents).where(eq(documents.userId, userId));
  const set = new Set<string>();
  for (const row of rows) {
    for (const tag of parseTags(row.tags)) set.add(tag);
  }
  return Array.from(set).sort();
}

export async function getDistinctSensitivities(userId: number): Promise<string[]> {
  const rows = await getDb()
    .select({ sensitivity: documents.sensitivity, tag: documents.tag })
    .from(documents)
    .where(eq(documents.userId, userId))
    ;
  const set = new Set<string>();
  for (const row of rows) {
    if (row.sensitivity) set.add(row.sensitivity);
    else if (row.tag) set.add(row.tag);
  }
  return Array.from(set).sort();
}
