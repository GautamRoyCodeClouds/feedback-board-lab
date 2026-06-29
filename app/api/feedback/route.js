import { NextResponse } from 'next/server';
import { z } from 'zod';
import { readAll, writeAll } from '../../../lib/store';
import { formatRelativeTime } from '../../../lib/dateUtils';

// Flaw #1 fix: read secret from env; fail loudly if missing
const adminKey = process.env.ADMIN_KEY;
if (!adminKey) throw new Error('ADMIN_KEY environment variable is not set');

// Flaw #2 fix: validation schema
const feedbackSchema = z.object({
  name: z.string().min(1).max(100),
  text: z.string().min(1).max(2000),
});

export async function GET() {
  const items = readAll();
  // Flaw #6 fix: formatRelativeTime is now properly imported from lib/dateUtils
  const formatted = items.map((item) => ({
    ...item,
    displayTime: formatRelativeTime(item.createdAt),
  }));
  return NextResponse.json(formatted);
}

export async function POST(request) {
  const body = await request.json();

  // Flaw #2 fix: validate and reject invalid input with 400
  const result = feedbackSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: result.error.issues }, { status: 400 });
  }

  const items = readAll();
  const newItem = {
    id: Date.now().toString(),
    name: result.data.name,
    text: result.data.text,
    createdAt: new Date().toISOString(),
  };
  items.push(newItem);

  // Flaw #5 fix: log error and return 500 instead of swallowing
  try {
    writeAll(items);
  } catch (err) {
    console.error('[feedback] POST write failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

export async function DELETE(request) {
  // Flaw #4 fix: check Authorization header server-side, never trust client body
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (token !== adminKey) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json();
  const items = readAll();
  const updated = items.filter((item) => item.id !== body.id);

  // Flaw #5 fix: same error handling for delete write
  try {
    writeAll(updated);
  } catch (err) {
    console.error('[feedback] DELETE write failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
