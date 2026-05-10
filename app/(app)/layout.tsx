import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import AppLayout from '@/components/Layout';

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  return <AppLayout user={session.user}>{children}</AppLayout>;
}
