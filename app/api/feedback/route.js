import { NextResponse } from 'next/server';
import { z } from 'zod';
import { formatRelativeTime } from '../../../lib/dateUtils';
import { readAll, writeAll } from '../../../lib/store';

const feedbackSchema = z.object({
  name: z.string().trim().min(1).max(100),
  text: z.string().trim().min(1).max(2000),
});

const deleteSchema = z.object({
  id: z.string().min(1),
});

function getAdminKey() {
  const adminKey = process.env.ADMIN_KEY;

  if (!adminKey) {
    throw new Error('ADMIN_KEY environment variable is required');
  }

  return adminKey;
}

function isAuthorized(request) {
  const authorization = request.headers.get('authorization');
  const adminKey = getAdminKey();

  return authorization === adminKey || authorization === `Bearer ${adminKey}`;
}

function logError(message, error) {
  console.error(message, error);
}

export async function GET() {
  try {
    const items = readAll();
    const formatted = items.map((item) => ({
      ...item,
      displayTime: formatRelativeTime(item.createdAt),
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    logError('Failed to read feedback', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const result = feedbackSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ error: 'Invalid feedback input' }, { status: 400 });
    }

    const items = readAll();
    const newItem = {
      id: Date.now().toString(),
      ...result.data,
      createdAt: new Date().toISOString(),
    };

    items.push(newItem);
    writeAll(items);

    return NextResponse.json(newItem, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    logError('Failed to create feedback', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    if (!isAuthorized(request)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const result = deleteSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ error: 'Invalid delete input' }, { status: 400 });
    }

    const items = readAll();
    const updated = items.filter((item) => item.id !== result.data.id);

    writeAll(updated);

    return NextResponse.json({ success: true });
  } catch (error) {
    logError('Failed to delete feedback', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
