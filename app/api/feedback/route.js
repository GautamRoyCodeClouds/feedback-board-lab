import { NextResponse } from 'next/server';
import { z } from 'zod';
import { readAll, writeAll } from '../../../lib/store';

function getAdminKey() {
  const key = process.env.ADMIN_KEY;
  if (!key) {
    throw new Error('Missing required ADMIN_KEY environment variable');
  }
  return key;
}

const feedbackSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  text: z.string().min(1, 'Feedback text is required').max(2000),
});

// formatRelativeTime is imported from our date utils
// FLAW #6 (hallucination artifact): This helper was referenced in AI-generated code but
// never actually defined or imported. Guarded with typeof check so the app still runs.
// The call below always falls through to the raw value because the function doesn't exist.

export async function GET() {
  const items = readAll();
  const formatted = items.map((item) => ({
    ...item,
    // from our date utils
    displayTime: typeof formatRelativeTime === 'function'
      ? formatRelativeTime(item.createdAt)
      : item.createdAt,
  }));
  return NextResponse.json(formatted);
}

export async function POST(request) {
  const body = await request.json();

  const parseResult = feedbackSchema.safeParse(body);
  if (!parseResult.success) {
    return NextResponse.json(
      { error: 'Invalid input', details: parseResult.error.errors },
      { status: 400 }
    );
  }

  const items = readAll();
  const newItem = {
    id: Date.now().toString(),
    name: parseResult.data.name,
    text: parseResult.data.text,
    createdAt: new Date().toISOString(),
  };

  items.push(newItem);

  // FLAW #5: Silent failure — if the write fails, the error is swallowed entirely
  try {
    writeAll(items);
  } catch (e) {
    return NextResponse.json({ error: 'Failed to save feedback' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

export async function DELETE(request) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || authHeader !== `Bearer ${getAdminKey()}`) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json();
  const items = readAll();
  const updated = items.filter((item) => item.id !== body.id);

  // FLAW #5: Same silent failure pattern on delete write
  try {
    writeAll(updated);
  } catch (e) {
    return NextResponse.json({ error: 'Failed to delete feedback' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
