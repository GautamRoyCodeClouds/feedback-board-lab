import { NextResponse } from 'next/server';
import { z } from 'zod';
import { readAll, writeAll } from '../../../lib/store';
import { formatRelativeTime } from '../../../lib/dateUtils';

// This handler reads/writes a file the build can't see, so it must never be
// statically cached — otherwise a production build would freeze the list.
export const dynamic = 'force-dynamic';

const feedbackSchema = z.object({
  name: z.string().trim().min(1).max(100),
  text: z.string().trim().min(1).max(2000),
});

export async function GET() {
  try {
    const items = readAll();
    const formatted = items.map((item) => ({
      ...item,
      displayTime: formatRelativeTime(item.createdAt),
    }));
    return NextResponse.json(formatted);
  } catch (err) {
    console.error('[feedback] GET failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  // Validate server-side; reject anything that doesn't fit the schema.
  const result = feedbackSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
  }

  const newItem = {
    id: crypto.randomUUID(),
    name: result.data.name,
    text: result.data.text,
    createdAt: new Date().toISOString(),
  };

  try {
    const items = readAll();
    items.push(newItem);
    writeAll(items);
  } catch (err) {
    console.error('[feedback] POST write failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

export async function DELETE(request) {
  // Secret comes from the environment and is required — fail loudly if missing.
  const ADMIN_KEY = process.env.ADMIN_KEY;
  if (!ADMIN_KEY) {
    console.error('[feedback] ADMIN_KEY is not configured');
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 });
  }

  // Authorization is enforced server-side against the env secret — never the client.
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (token !== ADMIN_KEY) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (typeof body.id !== 'string' || body.id.trim() === '') {
    return NextResponse.json({ error: 'id must be a non-empty string' }, { status: 400 });
  }

  try {
    const items = readAll();
    if (!items.some((item) => item.id === body.id)) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    writeAll(items.filter((item) => item.id !== body.id));
  } catch (err) {
    console.error('[feedback] DELETE write failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
