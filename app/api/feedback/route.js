import { NextResponse } from 'next/server';
import { z } from 'zod';
import { readAll, writeAll } from '../../../lib/store';
import { formatRelativeTime } from '../../../lib/dateUtils';

// FIX #1: Secret is read from the environment, never hardcoded in source.
function getAdminKey() {
  const key = process.env.ADMIN_KEY;
  if (!key) {
    // FIX #3 (silent failures): fail loudly when misconfigured rather than
    // silently allowing/denying access.
    throw new Error('ADMIN_KEY environment variable is not set');
  }
  return key;
}

// FIX #2: Validate every incoming payload before it touches storage.
const feedbackSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name too long (max 100)'),
  text: z.string().trim().min(1, 'Feedback is required').max(2000, 'Feedback too long (max 2000)'),
});

export async function GET() {
  try {
    const items = readAll();
    const formatted = items.map((item) => ({
      ...item,
      // FIX #6: formatRelativeTime is a real, imported helper now (lib/dateUtils.js).
      displayTime: formatRelativeTime(item.createdAt),
    }));
    return NextResponse.json(formatted);
  } catch (err) {
    console.error('[feedback] read failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  // FIX #2: Reject invalid input with 400; store only validated data.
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

  // FIX #5: No silent failures — log the error and return 500 if the write fails.
  try {
    const items = readAll();
    items.push(newItem);
    writeAll(items);
  } catch (err) {
    console.error('[feedback] write failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

export async function DELETE(request) {
  // FIX #4: Authorization is enforced server-side against the secret in the
  // environment. The client can no longer grant itself admin rights.
  let adminKey;
  try {
    adminKey = getAdminKey();
  } catch (err) {
    console.error('[feedback] auth misconfigured:', err);
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 });
  }

  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (token !== adminKey) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body?.id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  // FIX #5: Same — surface write errors instead of swallowing them.
  try {
    const items = readAll();
    const updated = items.filter((item) => item.id !== body.id);
    writeAll(updated);
  } catch (err) {
    console.error('[feedback] delete write failed:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
