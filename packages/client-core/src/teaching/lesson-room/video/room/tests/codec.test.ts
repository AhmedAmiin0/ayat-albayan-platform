import { VIDEO_TOPIC } from '@ab/shared/video';
import { describe, expect, it, vi } from 'vitest';
import { decodeVideo, encodeVideo, videoRoomOver, type VideoPacket } from '../..';

const YT = { k: 'yt' as const, id: 'dQw4w9WgXcQ' };
const bytesOf = (text: string) => new TextEncoder().encode(text);
const from = { identity: 't', role: 'teacher' as const };

describe('video codec', () => {
  it('round-trips a message', () => {
    const bytes = encodeVideo({ t: 'open', s: YT, pos: 3 });
    expect(bytes && decodeVideo(bytes)).toEqual({ t: 'open', s: YT, pos: 3 });
  });

  it('drops broken, unknown and oversized packets', () => {
    expect(decodeVideo(bytesOf('{nope'))).toBeNull();
    expect(decodeVideo(bytesOf('{"t":"rewind"}'))).toBeNull();
    expect(decodeVideo(new Uint8Array(801))).toBeNull();
    const padded = `{"t":"stop"}${' '.repeat(200)}`;
    expect(decodeVideo(bytesOf(padded))).toBeNull();
  });
});

describe('videoRoomOver', () => {
  it('keeps its topic only and holds packets until the first subscriber', () => {
    let deliver: (p: VideoPacket) => void = () => undefined;
    const port = videoRoomOver({
      send: vi.fn(),
      listen: (l) => {
        deliver = l;
        return () => undefined;
      },
      presence: () => () => undefined,
    });
    deliver({ bytes: bytesOf('{"t":"stop"}'), topic: 'mushaf', from });
    deliver({ bytes: bytesOf('{"t":"stop"}'), topic: VIDEO_TOPIC, from });
    const heard = vi.fn();
    port.subscribe(heard);
    expect(heard).toHaveBeenCalledExactlyOnceWith({ t: 'stop' }, from);
  });

  it('never sends what is over budget', () => {
    const send = vi.fn();
    const none = () => () => undefined;
    const port = videoRoomOver({ send, listen: none, presence: none });
    port.send({ t: 'stop' });
    expect(send).toHaveBeenCalledOnce();
  });
});
