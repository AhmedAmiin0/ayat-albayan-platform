// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { parsedCall } from '../../../../../core/http/testing/answering-call';
import { bookKeys } from '../../pages';
import { BOOK_ID } from '../../testing/book-state.builder';
import { aLessonBook, aPdf, LESSON_ID, MEETING_ID } from '../../testing/lesson-book.builder';
import { useBookUpload } from '..';
import { withSentBook } from '../sent-book';

it('an upload makes both lists read again, a lesson’s and a meeting’s', async () => {
  const client = new QueryClient();
  const keys = [
    bookKeys.lesson.of({ id: LESSON_ID, typed: '1' }),
    bookKeys.meeting.of({ id: MEETING_ID, typed: '1' }),
  ];
  keys.forEach((key) => client.setQueryData(key, { books: [] }));
  const api = parsedCall();
  const signed = { bucket: 'b', path: 'p', token: 't', signed_url: 'https://x.test/p' };
  const ticket = { book: aLessonBook(), upload: signed };
  api.onWrite((req) => (req.path.endsWith('/uploaded') ? aLessonBook() : ticket));
  const upload = vi.fn(async () => ({ error: null }));
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useBookUpload({ call: api.call, upload, maxMb: 1 }), {
    wrapper,
  });
  act(() => result.current.pick(aPdf()));
  await waitFor(() => expect(result.current.state).toBe('processing'));
  expect(keys.map((key) => client.getQueryState(key)?.isInvalidated)).toEqual([true, true]);
});

const PENDING = { id: BOOK_ID, title: 'نور البيان', status: 'processing', failure: null };
const libraryFile = { audience: 'chosen', owner_teacher_id: null } as const;

describe('a sent file has its row before the list is read again (docs/82 §3)', () => {
  const own = { books: [], own_pending: [] };
  const library = { ...own, can_upload: true, uploads_to_library: true };
  const mine = { ...library, uploads_to_library: false };
  const visiting = { ...mine, can_upload: false };

  it.each([
    { name: 'an own book in a lesson', book: {}, list: own, named: true },
    { name: 'an own book in a meeting they created', book: {}, list: mine, named: true },
    { name: 'an own book in a meeting of somebody else', book: {}, list: visiting, named: false },
    { name: 'a library file in a meeting', book: libraryFile, list: library, named: true },
    {
      name: 'a library file in a lesson, which never names it',
      book: libraryFile,
      list: own,
      named: false,
    },
    { name: 'a list that names no uploads', book: {}, list: { books: [] }, named: false },
    {
      name: 'a file that is ready already',
      book: { status: 'ready' as const },
      list: own,
      named: false,
    },
  ])('$name', ({ book, list, named }) => {
    const rows = withSentBook(aLessonBook(book), list)?.own_pending;
    expect(rows ?? []).toEqual(named ? [PENDING] : []);
  });

  it('a list not read yet stays so, and a row already there is not doubled', () => {
    expect(withSentBook(aLessonBook(), undefined)).toBeUndefined();
    const once = withSentBook(aLessonBook(), own);
    expect(withSentBook(aLessonBook(), once)?.own_pending).toEqual([PENDING]);
  });
});
