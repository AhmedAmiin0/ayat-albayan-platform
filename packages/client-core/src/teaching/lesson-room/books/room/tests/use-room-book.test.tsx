// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BOOK_ID, VERSION } from '../../testing/book-state.builder';
import { createMemoryBookRoom } from '../book-room';
import { useRoomBook } from '../use-room-book';
import type { RoomBookInput } from '../room-book.types';

const port = createMemoryBookRoom().join({ identity: 'teacher-1', role: 'teacher' });

describe('useRoomBook: one store per identity, live while connected', () => {
  it('opens once connected with a book, and a rejoin gets a new store', async () => {
    const input: RoomBookInput = { identity: 'teacher-1', role: 'teacher', port, connected: true };
    const { result, rerender } = renderHook((i: RoomBookInput) => useRoomBook(i), {
      initialProps: input,
    });
    expect(result.current).toMatchObject({ live: true, open: false });
    act(() => result.current.store.open({ id: BOOK_ID, version: VERSION }));
    expect(result.current.open).toBe(true);
    const first = result.current.store;
    rerender({ ...input, identity: 'teacher-2' });
    expect(result.current.store).not.toBe(first);
  });

  it('is not live before the identity is known or while disconnected; the sheet toggles', () => {
    const input = { identity: null, role: 'teacher' as const, port, connected: true };
    const { result } = renderHook(() => useRoomBook(input));
    expect(result.current.live).toBe(false);
    act(() => result.current.sheet.show());
    expect(result.current.sheet.shown).toBe(true);
    act(() => result.current.sheet.hide());
    expect(result.current.sheet.shown).toBe(false);
  });

  it('the refused line shows until hidden, and its hide stays the same for a timer', () => {
    const input = { identity: 'teacher-1', role: 'teacher' as const, port, connected: true };
    const { result } = renderHook(() => useRoomBook(input));
    const { show, hide } = result.current.refused;
    act(show);
    expect(result.current.refused).toMatchObject({ shown: true });
    expect(result.current.refused.hide).toBe(hide);
    act(hide);
    expect(result.current.refused.shown).toBe(false);
  });

  it('a moment of «reconnecting» keeps the book on its stage while its sync waits', () => {
    const input: RoomBookInput = { identity: 'teacher-1', role: 'teacher', port, connected: true };
    const { result, rerender } = renderHook((i: RoomBookInput) => useRoomBook(i), {
      initialProps: input,
    });
    act(() => result.current.store.open({ id: BOOK_ID, version: VERSION }));
    rerender({ ...input, connected: false, present: true });
    expect(result.current).toMatchObject({ live: false, open: true });
    rerender({ ...input, connected: false, present: false });
    expect(result.current.open).toBe(false);
  });
});
