import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPacedQueue } from '@ab/web-kit/classroom/room/agora/wire/paced-queue';
import type { OutLetter } from '@ab/web-kit/classroom/room/agora/wire/wire.types';

const packet = (size: number, tag: number) => new Uint8Array(size).fill(tag);
const many = (length: number, size: number) =>
  Array.from({ length }, (_x, tag) => packet(size, tag));
const live = (packets: Uint8Array[], topic = 'board') => ({ topic, to: [], batch: 0, packets });
const answer = (packets: Uint8Array[], over: Partial<OutLetter> = {}) => ({
  ...live(packets),
  to: ['late'],
  ...over,
});

function queue(send = vi.fn((_p: Uint8Array) => Promise.resolve()), writers = () => 1) {
  const paced = createPacedQueue({
    send,
    writers,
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
    const all = paced.push(live(many(45, 10)));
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
    void paced.push(live(many(12, 1024)));
    expect(send).toHaveBeenCalledTimes(5);
    await vi.advanceTimersByTimeAsync(1000);
    expect(send).toHaveBeenCalledTimes(10);
    await vi.advanceTimersByTimeAsync(1000);
    expect(send).toHaveBeenCalledTimes(12);
  });

  it('leaves room for the others: 30 packets a second are the whole channel’s', async () => {
    let writers = 2;
    const { paced, send } = queue(undefined, () => writers);
    void paced.push(live(many(60, 10)));
    expect(send).toHaveBeenCalledTimes(15);
    writers = 6;
    await vi.advanceTimersByTimeAsync(1000);
    expect(send).toHaveBeenCalledTimes(25);
  });

  it('fails only the message whose packet could not be sent', async () => {
    const send = vi.fn((p: Uint8Array) =>
      p[0] === 1 ? Promise.reject(new Error('down')) : Promise.resolve(),
    );
    const { paced } = queue(send);
    const lost = paced.push(live([packet(5, 1), packet(5, 2)]));
    const fine = paced.push(live([packet(5, 3)]));
    await expect(lost).rejects.toThrow('down');
    await expect(fine).resolves.toBeUndefined();
  });

  it('drops what waits when the room closes', async () => {
    const { paced, send } = queue();
    const waiting = paced.push(live(many(7, 1024)));
    const refused = expect(waiting).rejects.toThrow('room_closed');
    paced.stop();
    await refused;
    await vi.advanceTimersByTimeAsync(5000);
    expect(send).toHaveBeenCalledTimes(5);
    await expect(paced.push(live([packet(5, 1)]))).rejects.toThrow('room_closed');
  });
});

describe('which message goes first', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  /** The first second's bytes are spent, so that what follows has to wait. */
  function busy() {
    const all = queue();
    void all.paced.push(answer(many(5, 1024), { topic: 'spent' }));
    all.send.mockClear();
    const next = async () => {
      await vi.advanceTimersByTimeAsync(3000);
      return all.tags();
    };
    return { ...all, next };
  }

  it('the engine’s own, then the live ones, then the answers to a late joiner', async () => {
    const { paced, next } = busy();
    void paced.push(answer([packet(50, 1), packet(50, 2)]));
    void paced.push(live([packet(50, 3)], 'chat'));
    void paced.push(answer([packet(50, 4)], { topic: 'ab-room' }));
    expect(await next()).toEqual([4, 3, 1, 2]);
  });

  it('never the later of two on one topic: a cleared board would come back', async () => {
    const { paced, next } = busy();
    void paced.push(answer([packet(50, 1)], { topic: 'book' }));
    void paced.push(answer([packet(50, 2), packet(50, 3)]));
    void paced.push(live([packet(50, 4)]));
    expect(await next()).toEqual([2, 3, 4, 1]);
  });

  it('only the newest answer to the same people: the older one says less', async () => {
    const { paced, next } = busy();
    const first = paced.push(answer([packet(50, 1)], { batch: 1 }));
    void paced.push(answer([packet(50, 2)], { batch: 1 }));
    void paced.push(answer([packet(50, 3)], { batch: 1, to: ['other'] }));
    void paced.push(answer([packet(50, 4)], { batch: 2 }));
    void paced.push(answer([packet(50, 5)], { batch: 2 }));
    await expect(first).resolves.toBeUndefined();
    expect(await next()).toEqual([3, 4, 5]);
  });

  it('every word of the engine’s own: a second mute does not take back the first', async () => {
    const { paced, next } = busy();
    void paced.push(answer([packet(50, 1)], { topic: 'ab-room', batch: 1 }));
    void paced.push(answer([packet(50, 2)], { topic: 'ab-room', batch: 2 }));
    expect(await next()).toEqual([1, 2]);
  });
});
