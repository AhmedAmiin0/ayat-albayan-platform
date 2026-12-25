import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWire } from '@ab/web-kit/classroom/room/agora/wire';
import type { WireLetter } from '@ab/web-kit/classroom/room/agora/wire';

const text = (s: string) => Uint8Array.from(new TextEncoder().encode(s));
const random = (length: number) =>
  Uint8Array.from({ length }, () => Math.floor(Math.random() * 256));

/** Two ends of one channel: what `from` sends is given to `to` as uid 7. */
function pair(identity = 'guest-1') {
  const packets: Uint8Array[] = [];
  const got: WireLetter[] = [];
  const from = createWire({
    identity: 'teacher-1',
    send: (p) => Promise.resolve(void packets.push(p)),
    deliver: () => undefined,
  });
  const to = createWire({
    identity,
    send: () => Promise.resolve(),
    deliver: (_uid, letter) => void got.push(letter),
  });
  const carry = () => Promise.all(packets.splice(0).map((p) => to.receive(7, p)));
  return { from, to, packets, got, carry };
}

describe('the wire of a room', () => {
  beforeEach(
    () => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }),
  );
  afterEach(() => void vi.useRealTimers());

  it('carries a short message as it is', async () => {
    const { from, got, carry } = pair();
    await from.send(text('hello'), { topic: 'board' });
    await carry();
    expect(got).toEqual([{ topic: 'board', to: [], payload: text('hello') }]);
  });

  it('deflates a payload over 256 bytes', async () => {
    const { from, got, packets, carry } = pair();
    const long = text('{"t":"draw"}'.repeat(300));
    await from.send(long, { topic: 'board' });
    expect(packets).toHaveLength(1);
    await carry();
    expect(got[0]?.payload).toEqual(long);
  });

  it('sends it plain when the browser cannot deflate', async () => {
    vi.stubGlobal('CompressionStream', undefined);
    const { from, got, packets, carry } = pair();
    const long = text('a'.repeat(900));
    await from.send(long, { topic: 'board' });
    vi.unstubAllGlobals();
    expect(packets[0]?.length).toBeGreaterThan(900);
    await carry();
    expect(got[0]?.payload).toEqual(long);
  });

  it('keeps a message as it was when deflating only makes it longer', async () => {
    const { from, got, carry } = pair();
    const noise = random(600);
    await from.send(noise, { topic: 'board' });
    await carry();
    expect(got[0]?.payload).toEqual(noise);
  });

  it('keeps the order of one sender, though only some need inflating', async () => {
    const { from, got, carry } = pair();
    const long = text('{"t":"draw"}'.repeat(300));
    await Promise.all([
      from.send(long, { topic: 'board' }),
      from.send(text('clear'), { topic: 'board' }),
    ]);
    await carry();
    expect(got.map((l) => l.payload.length)).toEqual([long.length, 5]);
  });

  it('gives a message with addressees to them alone', async () => {
    const named = pair('guest-1');
    const other = pair('guest-2');
    await named.from.send(text('x'), { topic: 'board', to: ['guest-1'] });
    await other.from.send(text('x'), { topic: 'board', to: ['guest-1'] });
    await Promise.all([named.carry(), other.carry()]);
    expect([named.got.length, other.got.length]).toEqual([1, 0]);
  });

  it('never throws on bytes that mean nothing, and goes on working', async () => {
    const { from, to, got, carry } = pair();
    await Promise.all(
      [[], [1], [9, 9, 9], [...random(40)], [...random(1024)]].map((b) =>
        to.receive(7, new Uint8Array(b)),
      ),
    );
    await from.send(text('hello'), { topic: 'board' });
    await carry();
    expect(got.map((l) => l.topic)).toEqual(['board']);
  });

  it('gives the next letter though the last one’s listener failed', async () => {
    const got: string[] = [];
    const packets: Uint8Array[] = [];
    const from = createWire({
      identity: 'a',
      send: (p) => Promise.resolve(void packets.push(p)),
      deliver: () => undefined,
    });
    const to = createWire({
      identity: 'b',
      send: () => Promise.resolve(),
      deliver: (_uid, { topic }) => {
        got.push(topic);
        if (topic === 'bad') throw new Error('listener');
      },
    });
    await from.send(text('1'), { topic: 'bad' });
    await from.send(text('2'), { topic: 'good' });
    await Promise.all(packets.map((p) => to.receive(7, p)));
    expect(got).toEqual(['bad', 'good']);
  });

  it('puts a long message behind the live ones', async () => {
    const { from, packets } = pair();
    const board = from.send(random(9000), { topic: 'board', to: ['guest-1'] });
    await vi.waitFor(() => expect(packets).toHaveLength(5));
    const stroke = from.send(text('stroke'), { topic: 'board' });
    await vi.advanceTimersByTimeAsync(1000);
    await Promise.all([board, stroke]);
    expect(packets.map((p) => p.length).indexOf(packets[5]?.length ?? 0)).toBe(5);
    expect(packets[5]?.length).toBeLessThan(40);
  });
});
