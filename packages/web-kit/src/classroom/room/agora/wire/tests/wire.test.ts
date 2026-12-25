import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWire } from '@ab/web-kit/classroom/room/agora/wire';
import { random, wirePair } from '@ab/web-kit/classroom/room/agora/testing/wire-pair.fixture';

const text = (s: string) => Uint8Array.from(new TextEncoder().encode(s));
describe('the wire of a room', () => {
  beforeEach(
    () => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }),
  );
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('carries a short message as it is', async () => {
    const { from, got, carry } = wirePair();
    await from.send(text('hello'), { topic: 'board' });
    await carry();
    expect(got).toEqual([{ topic: 'board', to: [], payload: text('hello') }]);
  });

  it('deflates a payload over 256 bytes', async () => {
    const { from, got, packets, carry } = wirePair();
    const long = text('{"t":"draw"}'.repeat(300));
    await from.send(long, { topic: 'board' });
    expect(packets).toHaveLength(1);
    await carry();
    expect(got[0]?.payload).toEqual(long);
  });

  it('sends it plain when the browser cannot deflate', async () => {
    vi.stubGlobal('CompressionStream', undefined);
    const { from, got, packets, carry } = wirePair();
    const long = text('a'.repeat(900));
    await from.send(long, { topic: 'board' });
    expect(packets[0]?.length).toBeGreaterThan(900);
    await carry();
    expect(got[0]?.payload).toEqual(long);
  });

  it('keeps a message as it was when deflating only makes it longer', async () => {
    const { from, got, carry } = wirePair();
    const noise = random(600);
    await from.send(noise, { topic: 'board' });
    await carry();
    expect(got[0]?.payload).toEqual(noise);
  });

  it('keeps the order of one sender, though only some need inflating', async () => {
    const { from, got, carry } = wirePair();
    const long = text('{"t":"draw"}'.repeat(300));
    await Promise.all([
      from.send(long, { topic: 'board' }),
      from.send(text('clear'), { topic: 'board' }),
    ]);
    await carry();
    expect(got.map((l) => l.payload.length)).toEqual([long.length, 5]);
  });

  it('gives a message with addressees to them alone', async () => {
    const named = wirePair('guest-1');
    const other = wirePair('guest-2');
    await named.from.send(text('x'), { topic: 'board', to: ['guest-1'] });
    await other.from.send(text('x'), { topic: 'board', to: ['guest-1'] });
    await Promise.all([named.carry(), other.carry()]);
    expect([named.got.length, other.got.length]).toEqual([1, 0]);
  });

  it('never throws on bytes that mean nothing, and goes on working', async () => {
    const { from, to, got, carry } = wirePair();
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
});
