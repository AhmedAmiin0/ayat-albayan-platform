import { MUSHAF_TOPIC } from '@ab/shared/mushaf';
import { describe, expect, it, vi } from 'vitest';
import { TEACHER } from '../../testing/mushaf-state.builder';
import { mushafRoomOver } from '../mushaf-room-over';
import type { MushafPacket } from '../mushaf-room.port';

function fakeTransport() {
  let deliver: (packet: MushafPacket) => void = () => undefined;
  const transport = {
    send: vi.fn(),
    listen: (listener: (packet: MushafPacket) => void) => {
      deliver = listener;
      return () => undefined;
    },
    presence: () => () => undefined,
  };
  const goto = (p: number) =>
    deliver({ bytes: new TextEncoder().encode(`{"t":"goto","p":${p}}`), topic: MUSHAF_TOPIC, from: TEACHER });
  return { transport, goto };
}

describe('mushaf port over a transport', () => {
  it('holds what arrives before the first subscriber and hands it over in order', () => {
    const { transport, goto } = fakeTransport();
    const port = mushafRoomOver(transport);
    goto(2);
    goto(3);
    const first = vi.fn();
    const second = vi.fn();
    port.subscribe(first);
    port.subscribe(second);
    goto(4);
    expect(first.mock.calls.map(([m]) => m)).toEqual([
      { t: 'goto', p: 2 },
      { t: 'goto', p: 3 },
      { t: 'goto', p: 4 },
    ]);
    expect(second.mock.calls.map(([m]) => m)).toEqual([{ t: 'goto', p: 4 }]);
  });

  it('keeps only the latest 256 while nobody listens', () => {
    const { transport, goto } = fakeTransport();
    const port = mushafRoomOver(transport);
    Array.from({ length: 300 }, (_, i) => goto((i % 600) + 1));
    const heard = vi.fn();
    port.subscribe(heard);
    expect(heard).toHaveBeenCalledTimes(256);
    expect(heard.mock.calls[0]?.[0]).toEqual({ t: 'goto', p: 45 });
  });
});
