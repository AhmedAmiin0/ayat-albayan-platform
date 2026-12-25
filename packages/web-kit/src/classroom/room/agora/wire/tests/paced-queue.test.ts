import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPacedQueue } from '@ab/web-kit/classroom/room/agora/wire/paced-queue';

const packet = (size: number, tag: number) => new Uint8Array(size).fill(tag);

function queue(send = vi.fn((_p: Uint8Array) => Promise.resolve())) {
  const paced = createPacedQueue({
    send,
    clock: {
      now: () => performance.now(),
      later: (run, ms) => {
        const timer = setTimeout(run, ms);
        return () => clearTimeout(timer);
      },
    },
  });
  const tags = () => send.mock.calls.map(([p]) => p[0]);
  return { paced, send, tags };
}

describe('the paced queue', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('sends at most 20 packets in any second', async () => {
    const { paced, send } = queue();
    const all = paced.push(
      Array.from({ length: 45 }, (_x, i) => packet(10, i)),
      'live',
    );
    expect(send).toHaveBeenCalledTimes(20);
    await vi.advanceTimersByTimeAsync(999);
    expect(send).toHaveBeenCalledTimes(20);
    await vi.advanceTimersByTimeAsync(1);
    expect(send).toHaveBeenCalledTimes(40);
    await vi.advanceTimersByTimeAsync(1000);
    expect(send).toHaveBeenCalledTimes(45);
    await expect(all).resolves.toBeUndefined();
  });

  it('sends at most 5 KB in any second', async () => {
    const { paced, send } = queue();
    void paced.push(
      Array.from({ length: 12 }, (_x, i) => packet(1024, i)),
      'bulk',
    );
    expect(send).toHaveBeenCalledTimes(5);
    await vi.advanceTimersByTimeAsync(1000);
    expect(send).toHaveBeenCalledTimes(10);
    await vi.advanceTimersByTimeAsync(1000);
    expect(send).toHaveBeenCalledTimes(12);
  });

  it('lets a live message pass the parts of a long one, and keeps the order of each kind', async () => {
    const { paced, tags } = queue();
    void paced.push(
      [1, 2, 3, 4, 5, 6, 7].map((tag) => packet(1024, tag)),
      'bulk',
    );
    void paced.push([packet(50, 20)], 'live');
    void paced.push([packet(50, 21)], 'live');
    await vi.advanceTimersByTimeAsync(1000);
    expect(tags()).toEqual([1, 2, 3, 4, 5, 20, 21, 6, 7]);
  });

  it('fails only the message whose packet could not be sent', async () => {
    const send = vi.fn((p: Uint8Array) =>
      p[0] === 1 ? Promise.reject(new Error('down')) : Promise.resolve(),
    );
    const { paced } = queue(send);
    const lost = paced.push([packet(5, 1), packet(5, 2)], 'live');
    const fine = paced.push([packet(5, 3)], 'live');
    await expect(lost).rejects.toThrow('down');
    await expect(fine).resolves.toBeUndefined();
  });

  it('drops what waits when the room closes', async () => {
    const { paced, send } = queue();
    const waiting = paced.push(
      Array.from({ length: 7 }, (_x, i) => packet(1024, i)),
      'bulk',
    );
    const refused = expect(waiting).rejects.toThrow('room_closed');
    paced.stop();
    await refused;
    await vi.advanceTimersByTimeAsync(5000);
    expect(send).toHaveBeenCalledTimes(5);
    await expect(paced.push([packet(5, 1)], 'live')).rejects.toThrow('room_closed');
  });
});
