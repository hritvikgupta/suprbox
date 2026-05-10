import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getDb } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(req: Request) {
  try {
    const { email, name, password } = await req.json();

    if (!email || !name || !password) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const db = getDb();
    const existing = await db.select().from(users).where(eq(users.email, email)).then((__r) => __r[0]);
    if (existing) {
      return NextResponse.json({ error: 'Email already exists' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await db.insert(users).values({ email, name, passwordHash });

    return NextResponse.json({ message: 'User created' });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
