// @vitest-environment jsdom
import type { LessonRoomBookList, OwnPendingBook } from '@ab/shared';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { aRoomBook, LESSON_ID } from '../../testing/lesson-book.builder';
import { BOOK_PREPARING_EVERY_MS, lessonBooksQuery, preparingEvery } from '..';

const own = (status: OwnPendingBook['status']): OwnPendingBook => ({
  id: 'b0000000-0000-4000-8000-0000000000ff',
  title: 'كتابي',
  status,
  failure: status === 'failed' ? 'locked' : null,
});
const list = (pending?: OwnPendingBook[]): LessonRoomBookList => ({
  books: [aRoomBook()],
  ...(pending && { own_pending: pending }),
});

describe("the sheet's list while the teacher's own book is being prepared", () => {
  it('is read again every few seconds while an own book is processing', () => {
    expect(preparingEvery(list([own('processing')]))).toBe(BOOK_PREPARING_EVERY_MS);
    expect(BOOK_PREPARING_EVERY_MS).toBeLessThanOrEqual(5000);
  });

  it('stops once nothing is processing: ready, failed, none, or an older API', () => {
    expect(preparingEvery(list([own('failed')]))).toBe(false);
    expect(preparingEvery(list([]))).toBe(false);
    expect(preparingEvery(list())).toBe(false);
    expect(preparingEvery(undefined)).toBe(false);
  });

  it('reads the list again by itself until the own book is ready, then stops', async () => {
    vi.useFakeTimers();
    const answers = [list([own('processing')]), list([]), list([])];
    const call = vi.fn(async () => answers.shift() ?? list([]));
    const client = new QueryClient();
    const observer = new QueryObserver(client, lessonBooksQuery(call, LESSON_ID));
    const stop = observer.subscribe(() => undefined);
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(BOOK_PREPARING_EVERY_MS);
    expect(call).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(BOOK_PREPARING_EVERY_MS * 3);
    expect(call).toHaveBeenCalledTimes(2);
    stop();
    vi.useRealTimers();
  });
});
