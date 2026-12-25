import { describe, expect, it } from 'vitest';
import {
  framesOf,
  MESSAGE_MAX,
  PACKET_MAX,
  readFrame,
} from '@ab/web-kit/classroom/room/agora/wire/frame';

const bytes = (length: number) => Uint8Array.from({ length }, (_x, i) => i % 251);

describe('the frames of one message', () => {
  it('fits a short message into one packet and reads it back', () => {
    const frames = framesOf({ id: 7, deflated: false, body: bytes(20) });
    expect(frames).toHaveLength(1);
    expect(readFrame(frames[0] ?? bytes(0))).toEqual({
      id: 7,
      part: 0,
      parts: 1,
      deflated: false,
      body: bytes(20),
    });
  });

  it('splits a long one into packets of at most 1 KB that say their place', () => {
    const body = bytes(2500);
    const frames = framesOf({ id: 0xffff_fff0, deflated: true, body });
    expect(frames.map((f) => f.length <= PACKET_MAX)).toEqual([true, true, true]);
    const read = frames.map(readFrame);
    expect(read.map((f) => [f?.id, f?.part, f?.parts, f?.deflated])).toEqual([
      [0xffff_fff0, 0, 3, true],
      [0xffff_fff0, 1, 3, true],
      [0xffff_fff0, 2, 3, true],
    ]);
    expect(read.flatMap((f) => [...(f?.body ?? [])])).toEqual([...body]);
  });

  it('refuses a message the receiver would never hold', () => {
    expect(() => framesOf({ id: 1, deflated: false, body: bytes(MESSAGE_MAX + 1) })).toThrow(
      'message_too_long',
    );
  });
});

describe('a packet that is not ours', () => {
  const good = framesOf({ id: 1, deflated: false, body: bytes(4) })[0] ?? bytes(0);
  const withByte = (at: number, value: number) =>
    Uint8Array.from(good, (b, i) => (i === at ? value : b));

  it.each([
    ['empty', bytes(0)],
    ['shorter than the header', good.slice(0, 9)],
    ['another version', withByte(0, 9)],
    ['a part past the last', withByte(7, 5)],
    ['no parts at all', withByte(9, 0)],
    ['more parts than a message may have', withByte(8, 255)],
  ])('reads %s as nothing', (_name, packet) => {
    expect(readFrame(packet)).toBeNull();
  });
});
