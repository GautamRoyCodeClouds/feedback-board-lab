import { NextResponse } from 'next/server';
import { z } from 'zod';
import { readAll, writeAll } from '../../../lib/store';

const feedbackSchema = z.object({
  name: z.string().min(1).max(100),
  text: z.string().min(1).max(2000),
});

const deleteSchema = z.object({
  id: z.string().min(1),
});

function getAdminKey() {
  const key = process.env.ADMIN_KEY;
  if (!key) {
    console.error('[feedback] ADMIN_KEY is not configured');
    throw new Error('ADMIN_KEY is required');
  }
  return key;
}

export async function GET() {
  const items = readAll();
  return NextResponse.json(items);
}

export async function POST(request) {
  const body = await request.json();
  const result = feedbackSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
  }

  const newItem = {
    id: Date.now().toString(),
    name: result.data.name,
    text: result.data.text,
    createdAt: new Date().toISOString(),
  };

  const items = readAll();
  items.push(newItem);

  try {
    writeAll(items);
  } catch (error) {
    console.error('[feedback] write failed:', error);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

export async function DELETE(request) {
  const authHeader = request.headers.get('authorization') ?? '';
  const token = authHeader.replace(/^Bearer\s+/i, '');
  const adminKey = getAdminKey();

  if (token !== adminKey) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json();
  const result = deleteSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
  }

  const items = readAll();
  const updated = items.filter((item) => item.id !== result.data.id);

  try {
    writeAll(updated);
  } catch (error) {
    console.error('[feedback] write failed:', error);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
