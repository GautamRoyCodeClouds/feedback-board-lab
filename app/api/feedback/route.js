import { NextResponse } from 'next/server';
import { readAll, writeAll } from '../../../lib/store';
import { z } from 'zod';
import { formatRelativeTime } from '../../../lib/dateUtils';

const feedbackSchema = z.object({

  name: z.string().min(1).max(100),
  text: z.string().min(1).max(2000),
});

// Secret key for administrative actions, loaded from environment
const ADMIN_KEY = process.env.ADMIN_KEY;
if (!ADMIN_KEY) {
  throw new Error('Missing ADMIN_KEY environment variable');
}

// formatRelativeTime is imported from our date utils
// FLAW #6 (hallucination artifact): This helper was referenced in AI-generated code but
// never actually defined or imported. Guarded with typeof check so the app still runs.
// The call below always falls through to the raw value because the function doesn't exist.

export async function GET() {
  const items = readAll();
  const formatted = items.map((item) => ({
    ...item,
    displayTime: formatRelativeTime(item.createdAt),
  }));
  return NextResponse.json(formatted);
}

export async function POST(request) {
  const body = await request.json();
  const validation = feedbackSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json({ error: 'Invalid input', details: validation.error.format() }, { status: 400 });
  }

  const { name, text } = validation.data;
  const items = readAll();

  const newItem = {
    id: Date.now().toString(),
    name,
    text,
    createdAt: new Date().toISOString(),
  };

  items.push(newItem);

  try {
    writeAll(items);
  } catch (e) {
    console.error('Failed to save feedback:', e);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

export async function DELETE(request) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || authHeader !== `Bearer ${ADMIN_KEY}`) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json();


  const items = readAll();
  const updated = items.filter((item) => item.id !== body.id);

  try {
    writeAll(updated);
  } catch (e) {
    console.error('Failed to delete feedback:', e);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
