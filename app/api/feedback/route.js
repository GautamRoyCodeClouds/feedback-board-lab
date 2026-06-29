import { NextResponse } from 'next/server';
import { z } from 'zod';
import { readAll, writeAll } from '../../../lib/store';
import { formatRelativeTime } from '../../../lib/dateUtils';

const ADMIN_KEY = process.env.ADMIN_KEY?.trim();

if (!ADMIN_KEY) {
  throw new Error('ADMIN_KEY environment variable is not set.');
}

const feedbackSchema = z.object({
  name: z.string().trim().min(1).max(100),
  text: z.string().trim().min(1).max(2000),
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
  let body;

  try {
    body = await request.json();
  } catch (error) {
    console.error('Failed to parse feedback payload:', error);
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const result = feedbackSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: 'Invalid feedback payload.' }, { status: 400 });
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
  } catch (error) {
    console.error('Failed to save feedback:', error);
    return NextResponse.json({ error: 'Unable to save feedback.' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

export async function DELETE(request) {
  const authHeader = request.headers.get('authorization')?.trim();
  const providedAdminKey = authHeader?.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : '';

  if (!providedAdminKey || providedAdminKey !== ADMIN_KEY) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch (error) {
    console.error('Failed to parse delete payload:', error);
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const id = typeof body?.id === 'string' ? body.id.trim() : '';
  if (!id) {
    return NextResponse.json({ error: 'Missing id.' }, { status: 400 });
  }

  const items = readAll();
  const updated = items.filter((item) => item.id !== id);

  try {
    writeAll(updated);
  } catch (error) {
    console.error('Failed to delete feedback:', error);
    return NextResponse.json({ error: 'Unable to delete feedback.' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
