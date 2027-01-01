// @vitest-environment jsdom
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiError } from '../../../../../core/http';
import { parsedCall } from '../../../../../core/http/testing/answering-call';
import { aRoomBook, LESSON_ROOM } from '../../testing/lesson-book.builder';
import { bookKeys, listRefused, useRoomBookList } from '..';

const refusal = () => new ApiError(403, { code: 'not_lesson_teacher' });

/** The sheet's read of a lesson's list, answered by `answer`, opened and closed at will. */
function aSheet(answer: () => unknown) {
  const api = parsedCall();
  api.onRead(answer);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const input = { call: api.call, target: LESSON_ROOM };
  const open = () =>
    renderHook(({ on }) => useRoomBookList({ ...input, on }), {
      wrapper,
      initialProps: { on: true },
    });
  return { api, client, open };
}

const comeBack = () =>
  act(async () => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });

describe('the lesson’s list refused to an admin who does not teach it', () => {
  afterEach(() => focusManager.setFocused(undefined));

  it('is told apart from a failed connection and from any other refusal', () => {
    expect(listRefused(refusal())).toBe(true);
    expect(listRefused(new ApiError(403, { code: 'forbidden' }))).toBe(false);
    expect(listRefused(new TypeError('Network request failed'))).toBe(false);
    expect(listRefused(null)).toBe(false);
  });

  it('is not asked again: the sheet opened anew, the page back in view, an upload', async () => {
    const { api, client, open } = aSheet(() => Promise.reject(refusal()));
    const first = open();
    await waitFor(() => expect(first.result.current.isError).toBe(true));
    first.rerender({ on: false });
    first.rerender({ on: true });
    first.unmount();
    const second = open();
    await comeBack();
    await act(() => client.invalidateQueries({ queryKey: bookKeys.lesson.all }));
    expect(listRefused(second.result.current.error)).toBe(true);
    expect(api.reads()).toHaveLength(1);
  });

  it('a list that failed for another reason is asked again', async () => {
    const answers = [() => Promise.reject(new Error('down')), () => ({ books: [aRoomBook()] })];
    const { api, open } = aSheet(() => answers.shift()?.());
    const first = open();
    await waitFor(() => expect(first.result.current.isError).toBe(true));
    first.unmount();
    const second = open();
    await waitFor(() => expect(second.result.current.data?.books).toHaveLength(1));
    expect(api.reads()).toHaveLength(2);
  });
});
