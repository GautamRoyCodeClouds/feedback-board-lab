import { NextResponse } from 'next/server';
import { z } from 'zod';
import { readAll, writeAll } from '../../../lib/store';
import { formatRelativeTime } from '../../../lib/dateUtils';

const ADMIN_KEY = process.env.ADMIN_KEY;

const feedbackSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name must be 100 characters or fewer'),
  text: z.string().min(1, 'Feedback is required').max(2000, 'Feedback must be 2000 characters or fewer'),
});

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

  const result = feedbackSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ errors: result.error.flatten().fieldErrors }, { status: 400 });
  }

  const items = readAll();
  const newItem = {
    id: Date.now().toString(),
    name: result.data.name,
    text: result.data.text,
    createdAt: new Date().toISOString(),
  };

  items.push(newItem);

  try {
    writeAll(items);
  } catch (err) {
    console.error('[feedback] write failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

export async function DELETE(request) {
  const ADMIN_KEY = process.env.ADMIN_KEY;
  if (!ADMIN_KEY) {
    console.error('[feedback] ADMIN_KEY environment variable is not set');
    return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
  }

  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token || token !== ADMIN_KEY) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json();
  const items = readAll();
  const updated = items.filter((item) => item.id !== body.id);

  try {
    writeAll(updated);
  } catch (err) {
    console.error('[feedback] delete write failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
