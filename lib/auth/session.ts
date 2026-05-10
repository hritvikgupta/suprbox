import { auth } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function getCurrentUser() {
  const session = await auth();
  if (!session?.user?.email) return null;
  
  const user = await getDb()
    .select()
    .from(users)
    .where(eq(users.email, session.user.email))
    .then((__r) => __r[0]);
    
  return user;
}
