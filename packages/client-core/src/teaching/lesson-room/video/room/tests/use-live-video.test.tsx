// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useLiveVideo } from '../..';
import { fakePort } from './fake-port';

const YT = { k: 'yt' as const, id: 'dQw4w9WgXcQ' };
const TEACHER = { identity: 't', role: 'teacher' as const };

describe('useLiveVideo', () => {
  it('shows a video only while live, and keeps one store per identity', () => {
    const room = fakePort([TEACHER]);
    const initialProps = { identity: 'g-1', live: false };
    const { result, rerender } = renderHook(
      (p: { identity: string; live: boolean }) =>
        useLiveVideo({ ...p, role: 'guest', port: room.port }),
      { initialProps },
    );
    const first = result.current.video;
    rerender({ identity: 'g-1', live: true });
    act(() => room.hear({ t: 'open', s: YT, pos: 0 }, TEACHER));
    expect(result.current.open).toBe(true);
    expect(result.current.video).toBe(first);
    rerender({ identity: 'g-2', live: true });
    expect(result.current.video).not.toBe(first);
    expect(result.current.open).toBe(false);
  });

  it('a moment of «reconnecting» keeps the video on its stage: the sync waits, the store stays', () => {
    const room = fakePort([TEACHER]);
    const initialProps = { live: true, present: true };
    const { result, rerender } = renderHook(
      (p: { live: boolean; present: boolean }) =>
        useLiveVideo({ ...p, identity: 'g-1', role: 'guest', port: room.port }),
      { initialProps },
    );
    act(() => room.hear({ t: 'open', s: YT, pos: 0 }, TEACHER));
    const store = result.current.video;
    rerender({ live: false, present: true });
    expect(result.current.open).toBe(true);
    expect(result.current.video).toBe(store);
    rerender({ live: false, present: false });
    expect(result.current.open).toBe(false);
  });
});
