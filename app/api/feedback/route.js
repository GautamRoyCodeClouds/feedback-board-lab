import { NextResponse } from 'next/server';
import { z } from 'zod';
import { readAll, writeAll } from '../../../lib/store';
import { formatRelativeTime } from '../../../lib/dateUtils';

// FIX #1: No more hardcoded secret — read from environment variable.
// Fail loudly at request time if the variable is not configured.
function getAdminKey() {
  const key = process.env.ADMIN_KEY;
  if (!key) {
    throw new Error('ADMIN_KEY environment variable is not set. Add it to .env.local.');
  }
  return key;
}

// FIX #2: Zod schema — validated before anything is written to storage.
const feedbackSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name must be 100 characters or fewer'),
  text: z.string().min(1, 'Feedback text is required').max(2000, 'Feedback must be 2000 characters or fewer'),
});

export async function GET() {
  const items = readAll();
  // FIX #6: formatRelativeTime now exists in lib/dateUtils.js — no more hallucination guard needed.
  const formatted = items.map((item) => ({
    ...item,
    displayTime: formatRelativeTime(item.createdAt),
  }));
  return NextResponse.json(formatted);
}

export async function POST(request) {
  // FIX #2: Parse and validate input with Zod before touching storage.
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const result = feedbackSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
  }

  const { name, text } = result.data; // only store validated data
  const newItem = {
    id: Date.now().toString(),
    name,
    text,
    createdAt: new Date().toISOString(),
  };

  const items = readAll();
  items.push(newItem);

  // FIX #5: Log errors and return 500 — never claim success on a failed write.
  try {
    writeAll(items);
  } catch (err) {
    console.error('[feedback] POST write failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

export async function DELETE(request) {
  // FIX #4: Authorization enforced server-side via Authorization header.
  // We never trust anything the client sends in the body.
  let adminKey;
  try {
    adminKey = getAdminKey();
  } catch (err) {
    console.error('[feedback] ADMIN_KEY missing:', err.message);
    return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
  }

  const token = request.headers.get('authorization')?.replace('Bearer ', '').trim();
  if (!token || token !== adminKey) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body.id || typeof body.id !== 'string') {
    return NextResponse.json({ error: 'Missing or invalid id' }, { status: 400 });
  }

  const items = readAll();
  const updated = items.filter((item) => item.id !== body.id);

  // FIX #5: Same pattern — log the error, return 500, never swallow it.
  try {
    writeAll(updated);
  } catch (err) {
    console.error('[feedback] DELETE write failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
