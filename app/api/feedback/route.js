import { NextResponse } from 'next/server';
import { readAll, writeAll } from '../../../lib/store';
import { formatRelativeTime } from '../../../lib/dateUtils';
import { feedbackSchema } from '../../../lib/validation';

// Flaw #4: server-side authorization. Compares the Authorization header against
// the secret in process.env. Returns true only on an exact match.
function isAuthorized(request) {
  const adminKey = process.env.ADMIN_KEY;
  if (!adminKey) {
    // Flaw #1: fail loudly if the secret is not configured, never silently allow.
    throw new Error('ADMIN_KEY is not configured');
  }
  const header = request.headers.get('authorization') || '';
  const token = header.replace(/^Bearer\s+/i, '');
  return token === adminKey;
}

export function GET() {
  const items = readAll();
  const formatted = items.map((item) => ({
    ...item,
    displayTime: formatRelativeTime(item.createdAt), // Flaw #6: real helper now
  }));
  return NextResponse.json(formatted);
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  // Flaw #2: validate before touching storage.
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

  // Flaw #5: surface write failures as 500, never report false success.
  try {
    writeAll(items);
  } catch (err) {
    console.error('[feedback] write failed on POST:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

export async function DELETE(request) {
  // Flaw #4: enforce auth server-side; no trust in client-supplied flags.
  let authorized;
  try {
    authorized = isAuthorized(request);
  } catch (err) {
    console.error('[feedback] auth misconfigured:', err);
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 });
  }
  if (!authorized) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (!body || typeof body.id !== 'string') {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  const items = readAll();
  const updated = items.filter((item) => item.id !== body.id);

  // Flaw #5: same — surface delete-write failures.
  try {
    writeAll(updated);
  } catch (err) {
    console.error('[feedback] write failed on DELETE:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
