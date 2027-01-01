// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { answeringCall } from '../../../../../core/http/testing/answering-call';
import { BOOK_ID, MARK_ID, VERSION } from '../../testing/book-state.builder';
import { LESSON_ID, STUDENT_ID } from '../../testing/lesson-book.builder';
import type { LessonBand } from '../../store';
import type { BookSaveRoom } from '../book-marks-save.types';
import { useBookMarksSave, useRoomBookMarksSave } from '..';

const rings = [
  { id: MARK_ID, b: BOOK_ID, v: VERSION, p: 1, x: 0.5, y: 0.5, k: 'mistake' as const, note: null },
];
const ONE = [{ id: STUDENT_ID, name: 'سارة' }];
const bands: LessonBand[] = [];
const save = (room: Omit<BookSaveRoom, 'rings' | 'bands'>) => () =>
  useBookMarksSave({ rings, bands, ...room });
const TWO = [...ONE, { id: 'b1000000-0000-4000-8000-000000000002', name: 'مريم' }];

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

describe('book marks save hooks', () => {
  it('saves to the only student and shows saved', async () => {
    const onSaveMarks = vi.fn(async () => undefined);
    const { result } = renderHook(save({ onSaveMarks, students: ONE }), {
      wrapper,
    });
    expect(result.current).toMatchObject({
      canSave: true,
      empty: false,
      studentId: STUDENT_ID,
      choices: [],
    });
    act(() => result.current.save());
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(onSaveMarks).toHaveBeenCalledWith({ studentId: STUDENT_ID, rings, bands, words: [] });
  });

  it('a group lesson waits for the teacher to pick whose report', () => {
    const onSaveMarks = vi.fn(async () => undefined);
    const { result } = renderHook(save({ onSaveMarks, students: TWO }), {
      wrapper,
    });
    expect(result.current).toMatchObject({ empty: true, studentId: null });
    act(() => result.current.save());
    expect(onSaveMarks).not.toHaveBeenCalled();
    act(() => result.current.setStudent(STUDENT_ID));
    expect(result.current.empty).toBe(false);
  });

  it('offers no save without a handler, and shows a failed save', async () => {
    const none = renderHook(save({ onSaveMarks: null, students: ONE }), {
      wrapper,
    });
    expect(none.result.current.canSave).toBe(false);
    const onSaveMarks = vi.fn(async () => Promise.reject(new Error('down')));
    const { result } = renderHook(save({ onSaveMarks, students: ONE }), {
      wrapper,
    });
    act(() => result.current.save());
    await waitFor(() => expect(result.current.status).toBe('error'));
  });

  it('a second press with the same rings replays the same idempotency key', async () => {
    const api = answeringCall({ saved: 1, replayed: false });
    const make = vi.fn(() => '4b000000-0000-4000-8000-000000000001');
    const { result } = renderHook(
      () => useRoomBookMarksSave({ call: api.call, lessonId: LESSON_ID, make }),
      { wrapper },
    );
    await result.current({ rings, bands, studentId: STUDENT_ID });
    await result.current({ rings, bands, studentId: STUDENT_ID });
    expect(make).toHaveBeenCalledTimes(1);
    expect(api.writes()).toHaveLength(2);
  });
});
