import { NextResponse } from 'next/server';
import { readAll, writeAll } from '../../../lib/store';
import { z } from 'zod';

const feedbackSchema = z.object({
  name: z.string().min(1, 'name required').max(100),
  text: z.string().min(5, 'text too short').max(1000),
});

const deleteSchema = z.object({ id: z.string().min(1) });

export async function GET() {
  const items = readAll();
  // Return raw items; don't attempt to call undefined helpers.
  return NextResponse.json(items);
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch (err) {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const result = feedbackSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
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
  // Enforce server-side auth using ADMIN_KEY from env.
  const ADMIN_KEY = process.env.ADMIN_KEY;
  if (!ADMIN_KEY) {
    console.error('ADMIN_KEY missing from environment');
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 });
  }

  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.replace('Bearer ', '').trim();
  if (token !== ADMIN_KEY) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch (err) {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const result = deleteSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
  }

  const items = readAll();
  const updated = items.filter((item) => item.id !== result.data.id);

  try {
    writeAll(updated);
  } catch (err) {
    console.error('[feedback] write failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
