import { NextResponse } from 'next/server';
import { z } from 'zod';
import { readAll, writeAll } from '../../../lib/store';
import { formatRelativeTime } from '../../../lib/dateUtils';

const ADMIN_KEY = process.env.ADMIN_KEY;
if (!ADMIN_KEY) {
  throw new Error('Missing required env var: ADMIN_KEY');
}

const feedbackSchema = z.object({
  name: z.string().min(1).max(100),
  text: z.string().min(1).max(2000),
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
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
  }

  const { name, text } = result.data;
  const newItem = {
    id: Date.now().toString(),
    name,
    text,
    createdAt: new Date().toISOString(),
  };

  const items = readAll();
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
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (token !== ADMIN_KEY) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json();
  if (!body.id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }

  const items = readAll();
  const updated = items.filter((item) => item.id !== body.id);

  try {
    writeAll(updated);
  } catch (err) {
    console.error('[feedback] write failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
