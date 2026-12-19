// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createBookStore } from '../../store';
import { STUDENT } from '../../testing/book-state.builder';
import { createMemoryBookRoom } from '../book-room';
import { useBookSync } from '../use-book-sync';

describe('useBookSync', () => {
  it('connects while the port exists and asks for the page, and stops on unmount', () => {
    const memory = createMemoryBookRoom();
    const store = createBookStore(STUDENT);
    const port = memory.join(STUDENT);
    const { unmount } = renderHook(() => useBookSync(store, port));
    expect(memory.sent().map((s) => s.msg)).toEqual([{ t: 'sync-request' }]);
    unmount();
    store.state.setState({ studentPerm: true });
    expect(memory.sent()).toHaveLength(1);
  });

  it('does nothing while the room is not connected', () => {
    const memory = createMemoryBookRoom();
    renderHook(() => useBookSync(createBookStore(STUDENT), null));
    expect(memory.sent()).toEqual([]);
  });
});
