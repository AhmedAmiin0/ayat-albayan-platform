// @vitest-environment jsdom
import { bookPagesRequestSchema } from '@ab/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { parsedCall } from '../../../../../core/http/testing/answering-call';
import { BOOK_ID, VERSION } from '../../testing/book-state.builder';
import { aBookPagesAnswer, aRoomBook, LESSON_ROOM } from '../../testing/lesson-book.builder';
import { bookKeys, pagesBeside, useBookPage, useRoomBookList } from '..';

const book = { id: BOOK_ID, version: VERSION };

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const api = parsedCall();
  const asked: number[] = [];
  api.onWrite((req) => {
    const { from } = bookPagesRequestSchema.parse(req.body);
    asked.push(from);
    return aBookPagesAnswer({ page: from, count: 3 });
  });
  api.onRead(() => ({ books: [aRoomBook()] }));
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, api, asked, wrapper };
}

describe('book page hooks', () => {
  it('lists the pages beside one, inside the book', () => {
    expect(pagesBeside(1, 3)).toEqual([2]);
    expect(pagesBeside(2, 3)).toEqual([1, 3]);
    expect(pagesBeside(3, 3)).toEqual([2]);
  });

  it('reads the page on screen and fetches the ones beside it ahead', async () => {
    const { client, api, asked, wrapper } = setup();
    const access = { call: api.call, target: LESSON_ROOM, token: 'tok' };
    const { result } = renderHook(() => useBookPage(access, { book, page: 2 }), { wrapper });
    await waitFor(() => expect(result.current.data?.count).toBe(3));
    await waitFor(() => expect(asked.toSorted()).toEqual([1, 2, 3]));
    expect(client.getQueryData(bookKeys.page(BOOK_ID, VERSION, 3))).toBeDefined();
  });

  it("reads the lesson's books only when asked to", async () => {
    const { api, wrapper } = setup();
    const off = renderHook(
      () => useRoomBookList({ call: api.call, target: LESSON_ROOM, on: false }),
      {
        wrapper,
      },
    );
    expect(off.result.current.fetchStatus).toBe('idle');
    const on = renderHook(
      () => useRoomBookList({ call: api.call, target: LESSON_ROOM, on: true }),
      {
        wrapper,
      },
    );
    await waitFor(() => expect(on.result.current.data?.books).toHaveLength(1));
  });
});
