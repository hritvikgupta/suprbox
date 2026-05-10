import { getCurrentUser } from '@/lib/auth/session';
import { getPreferences } from '@/lib/settings/preferences';
import SettingsClient from './client';

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const initial = await getPreferences(user.id);
  return <SettingsClient initial={initial} />;
}
