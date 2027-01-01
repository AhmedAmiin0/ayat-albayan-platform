// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { parsedCall } from '../../../../../core/http/testing/answering-call';
import { createBookStore } from '../../store';
import { BOOK_ID, MARK_ID, TEACHER, VERSION } from '../../testing/book-state.builder';
import { aTypedText, LESSON_ROOM, MEETING_ROOM } from '../../testing/lesson-book.builder';
import { useTypedPage, useWordMarks } from '..';

const book = { id: BOOK_ID, version: VERSION, typed: true } as const;
const WORD = { n: 1, h: 0, w: 1 } as const;

function readsPage(target: typeof LESSON_ROOM | typeof MEETING_ROOM, answer: () => unknown) {
  const api = parsedCall();
  api.onWrite(answer);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const access = { call: api.call, target, token: 'tok' };
  const view = renderHook(({ page }) => useTypedPage(access, { book, page }), {
    wrapper,
    initialProps: { page: 1 },
  });
  return { ...view, asked: () => api.writes().map((w) => [w.path, w.body]) };
}

describe('the typed page on screen (docs/74 Phase 2, docs/82 §3)', () => {
  it.each([LESSON_ROOM, MEETING_ROOM])(
    'in a $kind room it reads the text once and turns its pages without asking again',
    async (target) => {
      const { result, rerender, asked } = readsPage(target, aTypedText);
      expect(result.current).toMatchObject({ book: null, view: null, failed: false });
      await waitFor(() => expect(result.current.book?.title).toBe('تحفة الأطفال'));
      expect(result.current.view).toMatchObject({ count: 1, last: true });
      rerender({ page: 2 });
      expect(result.current.view?.items).toEqual([]);
      const path = `/${target.kind}s/${target.id}/books/${BOOK_ID}/text`;
      expect(asked()).toEqual([[path, { room_token: 'tok' }]]);
    },
  );

  it('a text that did not load says so, and trying again shows the page', async () => {
    const answers = [() => Promise.reject(new Error('offline')), aTypedText];
    const { result } = readsPage(MEETING_ROOM, () => answers.shift()?.());
    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.view).toBeNull();
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.view?.count).toBe(1));
    expect(result.current.failed).toBe(false);
  });
});

describe("one word's marks on the page on screen", () => {
  it('a mark on the word shows on it, and one on the next word leaves it alone', () => {
    const store = createBookStore(TEACHER, () => MARK_ID);
    store.receive({ t: 'open', b: BOOK_ID, v: VERSION, p: 1, k: 'text' }, TEACHER);
    const seen: unknown[] = [];
    const { result } = renderHook(() => {
      const marks = useWordMarks(store, WORD);
      seen.push(marks);
      return marks;
    });
    act(() => void store.markWord({ ...WORD, w: 2, k: 'mistake' }));
    expect([result.current.kinds, seen.length]).toEqual([[], 1]);
    act(() => void store.markWord({ ...WORD, k: 'tajweed' }));
    expect(result.current.kinds).toEqual(['tajweed']);
  });
});
