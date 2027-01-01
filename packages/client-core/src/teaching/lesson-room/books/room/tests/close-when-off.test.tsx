// @vitest-environment jsdom
import type { JoinRole } from '@ab/schedule';
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createBookStore } from '../../store';
import { BOOK_ID, VERSION } from '../../testing/book-state.builder';
import { useCloseBookWhenOff } from '../use-close-book-when-off';

const LEAD = { identity: 'teacher-9', role: 'teacher' } as const;

/** A viewer with a book on the stage, and what it then sends to the room. */
function viewer(role: JoinRole | null) {
  const store = createBookStore({ identity: 'me-1', role });
  store.receive({ t: 'open', b: BOOK_ID, v: VERSION, p: 1 }, LEAD);
  const sent: unknown[] = [];
  store.onSend((msg) => void sent.push(msg));
  return { store, sent };
}
const ON_STAGE = { live: true, open: true };
const CLOSED = [{ t: 'close' }];

describe('the books switch turned off (docs/74): a leader closes the shared book for everyone', () => {
  it('a teacher and an admin close it, once; nobody else does', () => {
    for (const role of ['teacher', 'admin'] as const) {
      const { store, sent } = viewer(role);
      const { rerender } = renderHook(
        (enabled: boolean) => useCloseBookWhenOff({ store, ...ON_STAGE }, { enabled, known: true }),
        { initialProps: true },
      );
      expect(sent).toEqual([]);
      rerender(false);
      rerender(false);
      expect(sent).toEqual(CLOSED);
    }
    for (const role of ['guest', 'guardian', 'assistant', 'sales', null] as const) {
      const { store, sent } = viewer(role);
      renderHook(() => useCloseBookWhenOff({ store, ...ON_STAGE }, { enabled: false }));
      expect(sent).toEqual([]);
    }
  });

  it('a switch that is not read yet closes nothing; absent, it counts as read', () => {
    const { store, sent } = viewer('teacher');
    const { rerender } = renderHook(
      (known: boolean | undefined) =>
        useCloseBookWhenOff({ store, ...ON_STAGE }, { enabled: false, known }),
      { initialProps: false as boolean | undefined },
    );
    expect(sent).toEqual([]);
    rerender(undefined);
    expect(sent).toEqual(CLOSED);
  });

  it('waits for the connection: a close nobody hears would leave the book with the others', () => {
    const { store, sent } = viewer('teacher');
    const { rerender } = renderHook(
      (live: boolean) => useCloseBookWhenOff({ store, live, open: true }, { enabled: false }),
      { initialProps: false },
    );
    expect(sent).toEqual([]);
    expect(store.state.getState().book).not.toBeNull();
    rerender(true);
    expect(sent).toEqual(CLOSED);
  });

  it('with no book on the stage nothing is sent', () => {
    const { store, sent } = viewer('teacher');
    renderHook(() => useCloseBookWhenOff({ store, live: true, open: false }, { enabled: false }));
    expect(sent).toEqual([]);
  });
});
