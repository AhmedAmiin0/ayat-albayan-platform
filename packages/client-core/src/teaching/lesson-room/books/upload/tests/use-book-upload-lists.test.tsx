// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { parsedCall } from '../../../../../core/http/testing/answering-call';
import { bookKeys } from '../../pages';
import { aLessonBook, aPdf, LESSON_ID, MEETING_ID } from '../../testing/lesson-book.builder';
import { useBookUpload } from '..';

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
