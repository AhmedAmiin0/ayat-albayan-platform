// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../../core/http';
import { parsedCall } from '../../../../../core/http/testing/answering-call';
import { createMushafStore } from '../../../mushaf';
import { createBookStore } from '../../store';
import { ADMIN, BOOK_ID, TEACHER, VERSION } from '../../testing/book-state.builder';
import { aBookPagesAnswer, aRoomBook, LESSON_ROOM } from '../../testing/lesson-book.builder';
import { useHideOrShow } from '..';

const book = { id: BOOK_ID, version: VERSION };
const refused = () => {
  throw new ApiError(403, { code: 'forbidden' });
};

/** An admin in a lesson; `list` answers the lesson's books as the server does for this login. */
function anAdmin(list: () => unknown, quranOn = true) {
  const api = parsedCall();
  api.onRead(list);
  api.onWrite(() => aBookPagesAnswer({ page: 14, count: 20 }));
  const [books, mushaf] = [createBookStore(ADMIN), createMushafStore(ADMIN)];
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const access = { call: api.call, target: LESSON_ROOM, token: 'tok' };
  const input = { books, mushaf, access, quranOn, onRefused: () => undefined };
  const hook = renderHook(() => useHideOrShow(input), { wrapper });
  const offers = () => {
    const now = hook.result.current;
    return now && `${now.does} ${now.what}`;
  };
  return { api, books, offers, press: () => act(() => hook.result.current?.press()) };
}

/** What a reload brings back from the saved book: off the stage, and remembered. */
const hiddenBefore = ({ books }: ReturnType<typeof anAdmin>) =>
  act(() => books.state.setState({ last: { book, page: 14 } }));

describe('the button of an admin in a lesson (docs/82 §4)', () => {
  it.each([true, false])(
    'the lesson’s own teacher finds the hidden book after a reload (mushaf on: %s)',
    async (quranOn) => {
      const a = anAdmin(() => ({ books: [aRoomBook()] }), quranOn);
      hiddenBefore(a);
      await waitFor(() => expect(a.offers()).toBe('show book'));
      a.press();
      expect(a.books.state.getState()).toMatchObject({ book, page: 14 });
      expect(a.offers()).toBe('hide book');
    },
  );

  it('the lesson’s own teacher can hide a book that a reload brought back on the stage', async () => {
    const a = anAdmin(() => ({ books: [aRoomBook()] }));
    act(() => a.books.state.setState({ book, page: 3 }));
    await waitFor(() => expect(a.offers()).toBe('hide book'));
  });

  it('one who only visits is refused the list: only the mushaf, before and after a book', async () => {
    const a = anAdmin(refused);
    act(() => a.books.receive({ t: 'open', b: BOOK_ID, v: VERSION, p: 2 }, TEACHER));
    expect(a.offers()).toBeNull();
    act(() => a.books.receive({ t: 'close' }, TEACHER));
    await waitFor(() => expect(a.api.reads()).toHaveLength(1));
    await act(async () => undefined);
    expect(a.offers()).toBe('show quran');
  });

  it('one who only visits is not refused twice, whatever comes on the stage', async () => {
    const a = anAdmin(() => {
      throw new ApiError(403, { code: 'not_lesson_teacher' });
    });
    act(() => a.books.receive({ t: 'open', b: BOOK_ID, v: VERSION, p: 2 }, TEACHER));
    await waitFor(() => expect(a.api.reads()).toHaveLength(1));
    await act(async () => undefined);
    act(() => a.books.receive({ t: 'close' }, TEACHER));
    act(() => a.books.state.setState({ last: null }));
    act(() => a.books.receive({ t: 'open', b: BOOK_ID, v: VERSION, p: 2 }, TEACHER));
    await act(async () => undefined);
    expect([a.offers(), a.api.reads().length]).toEqual([null, 1]);
  });

  it('with no book to remember nothing is asked', async () => {
    const a = anAdmin(() => ({ books: [aRoomBook()] }));
    await act(async () => undefined);
    expect([a.offers(), a.api.reads()]).toEqual(['show quran', []]);
  });
});
