import { getCurrentUser } from '@/lib/auth/session';
import RuleBuilderPage from './client';

export default async function NewRulePage() {
  const user = await getCurrentUser();
  if (!user) return null;

  return <RuleBuilderPage />;
}
