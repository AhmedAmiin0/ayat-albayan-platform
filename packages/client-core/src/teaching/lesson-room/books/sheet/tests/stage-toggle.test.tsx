// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../../../core/http';
import { answeringCall, parsedCall } from '../../../../../core/http/testing/answering-call';
import { createMushafStore } from '../../../mushaf';
import type { BookSender, OpenBook } from '../../model';
import { createBookStore } from '../../store';
import { BOOK_ID, OTHER_BOOK_ID, STUDENT, TEACHER, VERSION } from '../../testing/book-state.builder';
import { aBookPagesAnswer, aTypedText, MEETING_ROOM } from '../../testing/lesson-book.builder';
import { useHideOrShow } from '..';

const book = { id: BOOK_ID, version: VERSION };
interface Setup {
  me?: BookSender;
  quranOn?: boolean;
  api?: ReturnType<typeof answeringCall>;
}

function setup({ me = TEACHER, quranOn = true, api }: Setup = {}) {
  const books = createBookStore(me);
  const mushaf = createMushafStore(me);
  const { call } = api ?? answeringCall(aBookPagesAnswer({ page: 14, count: 20 }));
  const access = { call, target: MEETING_ROOM, token: 'tok' };
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const onRefused = vi.fn();
  const input = { books, mushaf, access, quranOn, onRefused };
  const hook = renderHook(() => useHideOrShow(input), { wrapper });
  const press = () => act(() => hook.result.current?.press());
  const offers = () => {
    const now = hook.result.current;
    return now && `${now.does} ${now.what}`;
  };
  return { books, mushaf, onRefused, press, offers };
}

describe('one button hides what is on the stage and shows it again (docs/82 §4)', () => {
  it('hides page 14 and shows page 14 again, with its marks', () => {
    const s = setup();
    act(() => s.books.open(book, 14));
    const id = s.books.mark({ p: 14, x: 0.5, y: 0.5, k: 'mistake' }) ?? '';
    expect(s.offers()).toBe('hide book');
    s.press();
    expect(s.books.state.getState().book).toBeNull();
    expect(s.offers()).toBe('show book');
    s.press();
    expect(s.books.state.getState()).toMatchObject({ book, page: 14 });
    expect(s.books.state.getState().marks[id]).toBeDefined();
  });

  it('a book, then the Quran, hidden: the Quran comes back', () => {
    const s = setup();
    act(() => s.books.open(book, 14));
    act(() => s.books.close());
    act(() => s.mushaf.open(5));
    expect(s.offers()).toBe('hide quran');
    s.press();
    expect(s.offers()).toBe('show quran');
    s.press();
    expect(s.mushaf.state.getState()).toMatchObject({ open: true, page: 5 });
    expect(s.books.state.getState().book).toBeNull();
  });

  it('nothing opened yet shows the mushaf; with its switch off there is no button', () => {
    expect(setup().offers()).toBe('show quran');
    expect(setup({ quranOn: false }).offers()).toBeNull();
  });

  it('a press sends only the close or the open, never a sync that would replace marks', () => {
    const s = setup();
    act(() => s.books.open(book, 14));
    const sent: unknown[] = [];
    s.books.onSend((msg) => sent.push(msg));
    s.press();
    s.press();
    expect(sent).toEqual([{ t: 'close' }, { t: 'open', b: BOOK_ID, v: VERSION, p: 14 }]);
  });

  it('nobody but a leader gets it', () => {
    expect(setup({ me: STUDENT }).offers()).toBeNull();
  });
});

describe('a book refused when it is shown again (docs/82 §4)', () => {
  const refusing = (status: number, code: string) => {
    const api = parsedCall();
    api.onWrite(() => {
      throw new ApiError(status, { code });
    });
    return api;
  };
  const shownAgain = (api: ReturnType<typeof refusing>, shown: OpenBook = book) => {
    const s = setup({ api });
    act(() => s.books.open(shown, 14));
    s.press();
    s.press();
    return s;
  };

  it.each([book, { ...book, typed: true as const }])('is forgotten, and said so: %o', async (shown) => {
    const s = shownAgain(refusing(403, 'book_pages_refused'), shown);
    await waitFor(() => expect(s.offers()).toBe('show quran'));
    expect(s.books.state.getState()).toMatchObject({ book: null, last: null });
    expect(s.onRefused).toHaveBeenCalledTimes(1);
  });

  it('a typed book whose text has a newer version is forgotten too', async () => {
    const api = answeringCall({ ...aTypedText(), version: 'b'.repeat(64) });
    const s = shownAgain(api, { ...book, typed: true });
    await waitFor(() => expect(s.offers()).toBe('show quran'));
    expect(s.books.state.getState()).toMatchObject({ book: null, last: null });
    expect(s.onRefused).toHaveBeenCalledTimes(1);
  });

  it('is forgotten without a word once another book is on the stage', async () => {
    const s = shownAgain(refusing(403, 'book_pages_refused'));
    const other = { ...book, id: OTHER_BOOK_ID };
    act(() => s.books.open(other));
    await waitFor(() => expect(s.books.state.getState().last).toBeNull());
    expect(s.books.state.getState().book).toEqual(other);
    expect(s.onRefused).not.toHaveBeenCalled();
  });

  it('a read that fails for another reason keeps the book on the stage', async () => {
    const api = refusing(503, 'classroom_not_configured');
    const s = shownAgain(api);
    await waitFor(() => expect(api.writes()).toHaveLength(1));
    await act(async () => undefined);
    expect(s.offers()).toBe('hide book');
    expect(s.onRefused).not.toHaveBeenCalled();
  });
});
