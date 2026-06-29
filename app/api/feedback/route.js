import { NextResponse } from 'next/server';
import { z } from 'zod';
import { readAll, writeAll } from '../../../lib/store';
import { formatRelativeTime } from '../../../lib/dateUtils';

// FIX #1: Read secret from environment — never hard-code it.
// Checked at call time so the missing-key error surfaces immediately on first request.
function getAdminKey() {
  const key = process.env.ADMIN_KEY;
  if (!key) throw new Error('ADMIN_KEY environment variable is required — add it to .env.local');
  return key;
}

// FIX #2: Validate input with zod before touching storage.
const feedbackSchema = z.object({
  name: z.string().min(1).max(100),
  text: z.string().min(1).max(2000),
});

export async function GET() {
  const items = readAll();
  // FIX #6: Use the real formatRelativeTime helper from lib/dateUtils.js.
  const formatted = items.map((item) => ({
    ...item,
    displayTime: formatRelativeTime(item.createdAt),
  }));
  return NextResponse.json(formatted);
}

export async function POST(request) {
  const body = await request.json();

  // FIX #2: Reject invalid payloads with 400.
  const result = feedbackSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: 'Invalid input', details: result.error.flatten() },
      { status: 400 },
    );
  }

  const items = readAll();
  const newItem = {
    id: Date.now().toString(),
    name: result.data.name,
    text: result.data.text,
    createdAt: new Date().toISOString(),
  };

  items.push(newItem);

  // FIX #5: Surface write errors — never swallow them silently.
  try {
    writeAll(items);
  } catch (e) {
    console.error('Failed to persist feedback:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

export async function DELETE(request) {
  // FIX #4: Enforce auth server-side via Authorization header — never trust the client body.
  const adminKey = getAdminKey();
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || authHeader !== `Bearer ${adminKey}`) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json();

  if (!body.id || typeof body.id !== 'string') {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }

  const items = readAll();
  const updated = items.filter((item) => item.id !== body.id);

  // FIX #5: Surface write errors on delete too.
  try {
    writeAll(updated);
  } catch (e) {
    console.error('Failed to persist feedback after delete:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
