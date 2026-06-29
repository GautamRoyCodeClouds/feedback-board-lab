import { NextResponse } from 'next/server';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { readAll, writeAll } from '../../../lib/store';

// F-10: Proper implementation of relative time formatting (was a hallucination artifact)
function formatRelativeTime(iso) {
  const diff = Date.now() - new Date(iso);
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(iso));
}

// F-04: Zod schemas validate all incoming body shapes
const PostSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100).trim(),
  text: z.string().min(1, 'Feedback is required').max(2000).trim(),
});

const DeleteSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});

// F-12: Pagination — returns up to 20 items per page by default
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const rawPage  = parseInt(searchParams.get('page')  ?? '1',  10);
  const rawLimit = parseInt(searchParams.get('limit') ?? '20', 10);
  const page   = Number.isNaN(rawPage)  ? 1  : Math.max(1, rawPage);
  const limit  = Number.isNaN(rawLimit) ? 20 : Math.min(50, rawLimit);
  const offset = (page - 1) * limit;

  const all = readAll();
  const slice = all.slice(offset, offset + limit);
  const formatted = slice.map((item) => ({
    ...item,
    displayTime: formatRelativeTime(item.createdAt),
  }));

  return NextResponse.json(formatted, {
    headers: {
      'X-Total-Count': String(all.length),
      'X-Page': String(page),
    },
  });
}

// F-04, F-05, F-14
export async function POST(request) {
  const body = await request.json();

  const parsed = PostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { name, text } = parsed.data;

  const items = readAll();
  const newItem = {
    id: randomUUID(), // F-14: unpredictable UUID instead of Date.now()
    name,
    text,
    createdAt: new Date().toISOString(),
  };
  items.push(newItem);

  try {
    await writeAll(items);
  } catch (e) {
    // F-05: propagate write errors — never swallow them silently
    console.error('[store] POST write failed:', e);
    return NextResponse.json({ error: 'Failed to save feedback.' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

// F-01, F-03, F-04, F-05
export async function DELETE(request) {
  // F-01 + F-03: secret comes from env; client-supplied isAdmin is never trusted
  const adminKey = process.env.ADMIN_KEY;
  if (!adminKey) {
    console.error('[auth] ADMIN_KEY env var is not set');
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 });
  }

  const auth  = request.headers.get('authorization') ?? '';
  const token = auth.replace('Bearer ', '').trim();
  if (!token || token !== adminKey) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json();
  const parsed = DeleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const items   = readAll();
  const updated = items.filter((item) => item.id !== parsed.data.id);

  try {
    await writeAll(updated);
  } catch (e) {
    // F-05: propagate write errors
    console.error('[store] DELETE write failed:', e);
    return NextResponse.json({ error: 'Failed to delete entry.' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
