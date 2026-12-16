// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMushafStore } from '../../store';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { createMemoryMushafRoom } from '../mushaf-room.memory.adapter';
import type { MushafRoomPort } from '../mushaf-room.port';
import { useMushafSync } from '../use-mushaf-sync';

describe('useMushafSync', () => {
  it('connects once the port exists and disconnects on unmount', () => {
    const room = createMemoryMushafRoom();
    const teacher = room.join(TEACHER);
    const mushaf = createMushafStore(STUDENT);
    const port: { current: MushafRoomPort | null } = { current: null };
    const { rerender, unmount } = renderHook(() => useMushafSync(mushaf, port.current));
    teacher.send({ t: 'goto', p: 3 });
    expect(mushaf.state.getState().page).toBe(1);
    port.current = room.join(STUDENT);
    rerender();
    teacher.send({ t: 'goto', p: 4 });
    expect(mushaf.state.getState().page).toBe(4);
    unmount();
    teacher.send({ t: 'goto', p: 5 });
    expect(mushaf.state.getState().page).toBe(4);
  });
});
