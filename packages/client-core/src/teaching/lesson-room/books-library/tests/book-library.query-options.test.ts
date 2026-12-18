import { bookLibraryRoutes } from '@ab/shared';
import { aLibraryBook } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { bookLibraryKeys, bookLibraryQueryOptions } from '..';

const answer = (...books: ReturnType<ReturnType<typeof aLibraryBook>['build']>[]) => ({
  state: { data: { books } },
});

describe('bookLibraryQueryOptions', () => {
  it('reads GET /books under the route key', async () => {
    const call = vi.fn().mockResolvedValue({ books: [] });
    const q = bookLibraryQueryOptions(call);
    expect(q.queryKey).toEqual(bookLibraryRoutes.list.key.of({}));
    expect(q.queryKey.slice(0, bookLibraryKeys.all.length)).toEqual([...bookLibraryKeys.all]);
    await q.queryFn();
    expect(call).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', path: '/books' }));
  });

  it('reads again only while a book is processing', () => {
    const { refetchInterval } = bookLibraryQueryOptions(vi.fn());
    expect(refetchInterval(answer(aLibraryBook().build()))).toBeGreaterThan(0);
    expect(refetchInterval(answer(aLibraryBook().ready().build()))).toBe(false);
    expect(refetchInterval(answer(aLibraryBook().failed('x').build()))).toBe(false);
    expect(refetchInterval({ state: { data: undefined } })).toBe(false);
  });
});
