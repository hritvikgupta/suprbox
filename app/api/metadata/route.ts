import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import {
  getSensitivityLevels,
  getDistinctSensitivities,
  getDistinctTags,
  addSensitivityLevel,
} from '@/lib/documents/metadata';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const [levels, distinctSensitivities, tags] = await Promise.all([
    getSensitivityLevels(user.id),
    getDistinctSensitivities(user.id),
    getDistinctTags(user.id),
  ]);
  const merged = Array.from(new Set([...levels, ...distinctSensitivities]));
  return NextResponse.json({ sensitivityLevels: merged, tags });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const level = typeof body?.sensitivityLevel === 'string' ? body.sensitivityLevel.trim() : '';
  if (!level) return NextResponse.json({ error: 'sensitivityLevel required' }, { status: 400 });
  const levels = await addSensitivityLevel(user.id, level);
  return NextResponse.json({ sensitivityLevels: levels });
}
