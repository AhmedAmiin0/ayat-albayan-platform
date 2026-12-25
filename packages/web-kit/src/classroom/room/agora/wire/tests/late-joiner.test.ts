import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { random, wirePair } from '@ab/web-kit/classroom/room/agora/testing/wire-pair.fixture';

describe('a board for a late joiner', () => {
  // Plain, so that every part waits in the queue at once and only the pace takes time.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    vi.stubGlobal('CompressionStream', undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('waits behind what is said to everyone meanwhile', async () => {
    const { from, got, packets, carry } = wirePair();
    const parts = [random(3000), random(3000)].map((part) =>
      from.send(part, { topic: 'board', to: ['guest-1'] }),
    );
    await vi.waitFor(() => expect(packets).toHaveLength(5));
    const word = from.send(random(4), { topic: 'mushaf' });
    await vi.advanceTimersByTimeAsync(3000);
    await vi.waitFor(() => Promise.all([...parts, word]));
    await carry();
    expect(got.map((l) => l.topic)).toEqual(['board', 'mushaf', 'board']);
  });

  it('sends every part of one answer, and a newer answer in place of what still waits', async () => {
    const { from, got, packets, carry } = wirePair();
    const board = (parts: Uint8Array[]) =>
      parts.map((part) => from.send(part, { topic: 'board', to: ['guest-1'] }));
    const old = board([random(4900), random(2000), random(2001)]);
    await vi.waitFor(() => expect(packets).toHaveLength(5));
    await vi.advanceTimersByTimeAsync(10);
    const fresh = board([random(400), random(401)]);
    await vi.advanceTimersByTimeAsync(5000);
    await Promise.all([...old, ...fresh]);
    await carry();
    expect(got.map((l) => l.payload.length)).toEqual([4900, 400, 401]);
  });
});
