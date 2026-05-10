import { NextResponse } from 'next/server';
import { seedDemoData } from '@/lib/db/seed';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const result = await seedDemoData({
      email: body.email,
      name: body.name,
      password: body.password,
    });
    if (result.alreadySeeded) {
      return NextResponse.json({ message: 'Already seeded for this user', userId: result.userId });
    }
    return NextResponse.json({ message: 'Seeded successfully', userId: result.userId, email: result.email });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
