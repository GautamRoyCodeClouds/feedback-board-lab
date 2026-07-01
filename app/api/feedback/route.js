import { NextResponse } from 'next/server';
import { z } from 'zod';
import { readAll, writeAll } from '../../../lib/store';

function getAdminKey() {
  const key = process.env.ADMIN_KEY;
  return key || null;
}

const feedbackSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  text: z.string().min(1, 'Feedback text is required').max(2000),
});

function formatRelativeTime(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (Number.isNaN(seconds) || seconds < 0) {
    return timestamp;
  }
  if (seconds < 60) {
    return 'just now';
  }
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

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

  const parseResult = feedbackSchema.safeParse(body);
  if (!parseResult.success) {
    return NextResponse.json(
      { error: 'Invalid input', details: parseResult.error.issues },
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

  // Log write errors and return 500 so the client does not get a false success response.
  try {
    writeAll(items);
  } catch (e) {
    console.error('Failed to save feedback:', e);
    return NextResponse.json({ error: 'Failed to save feedback' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

export async function DELETE(request) {
  const authHeader = request.headers.get('authorization');
  const adminKey = getAdminKey();

  if (!adminKey || authHeader !== `Bearer ${adminKey}`) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json();
  const items = readAll();
  const updated = items.filter((item) => item.id !== body.id);

  // Log write errors and return 500 so the client does not get a false success response.
  try {
    writeAll(updated);
  } catch (e) {
    console.error('Failed to delete feedback:', e);
    return NextResponse.json({ error: 'Failed to delete feedback' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
