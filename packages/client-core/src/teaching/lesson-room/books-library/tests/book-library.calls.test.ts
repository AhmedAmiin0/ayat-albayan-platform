import { describe, expect, it, vi } from 'vitest';
import { bookLibraryCalls } from '..';

const ID = 'b1000000-0000-4000-8000-000000000001';
const sent = (call: ReturnType<typeof vi.fn>) => call.mock.calls[0]?.[0];

describe('bookLibraryCalls', () => {
  it('asks for a slot with the title, hash and size', async () => {
    const call = vi.fn().mockResolvedValue({});
    const body = { title: 'كتاب', version: 'a'.repeat(64), size: 10 };
    await bookLibraryCalls(call).uploadUrl(body);
    expect(sent(call)).toMatchObject({
      body,
      route: { method: 'POST', path: '/books/upload-url' },
    });
  });

  it.each([
    ['uploaded', 'POST', '/books/:id/uploaded'],
    ['retry', 'POST', '/books/:id/retry'],
  ] as const)('%s names the book', async (name, method, path) => {
    const call = vi.fn().mockResolvedValue({});
    await bookLibraryCalls(call)[name](ID);
    expect(sent(call)).toMatchObject({ params: { id: ID }, route: { method, path } });
  });

  it('assigns teachers and patches a book on its own path', async () => {
    const call = vi.fn().mockResolvedValue({});
    const calls = bookLibraryCalls(call);
    await calls.assign({ id: ID, body: { audience: 'all_teachers', teacher_ids: [] } });
    await calls.patch({ id: ID, body: { enabled: false } });
    expect(call.mock.calls[0]?.[0]).toMatchObject({
      params: { id: ID },
      route: { method: 'PUT', path: '/books/:id/teachers' },
    });
    expect(call.mock.calls[1]?.[0]).toMatchObject({
      params: { id: ID },
      body: { enabled: false },
      route: { method: 'PATCH', path: '/books/:id' },
    });
  });
});
