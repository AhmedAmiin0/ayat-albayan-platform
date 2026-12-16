import { MUSHAF_TOPIC } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import type { DataPacketIn } from '@ab/web-kit/classroom/room/components/room-types';
import { livekitMushafPort } from '@ab/web-kit/classroom/room/mushaf/livekit-mushaf.adapter';

const TEACHER = { identity: 't-1', role: 'teacher' as const };
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

function fakeRoom() {
  const listeners = new Set<(packet: DataPacketIn) => void>();
  const sendData = vi.fn();
  const onData = (listener: (packet: DataPacketIn) => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  const emit = (packet: DataPacketIn) => listeners.forEach((l) => l(packet));
  return { room: { sendData, onData }, sendData, emit };
}

describe('livekit mushaf adapter', () => {
  it('sends on the mushaf topic, to some identities when asked', () => {
    const { room, sendData } = fakeRoom();
    const port = livekitMushafPort(room);
    port.send({ t: 'goto', p: 2 });
    port.send({ t: 'sync-request' }, ['s-1']);
    expect(sendData).toHaveBeenNthCalledWith(1, bytes({ t: 'goto', p: 2 }), {
      topic: MUSHAF_TOPIC,
    });
    expect(sendData).toHaveBeenNthCalledWith(2, bytes({ t: 'sync-request' }), {
      topic: MUSHAF_TOPIC,
      to: ['s-1'],
    });
  });

  it('passes valid packets on its topic with the participant as sender', () => {
    const { room, emit } = fakeRoom();
    const heard = vi.fn();
    const off = livekitMushafPort(room).subscribe(heard);
    emit({ bytes: bytes({ t: 'goto', p: 3 }), topic: 'board', from: TEACHER });
    emit({ bytes: bytes({ t: 'goto', p: 3, by: 'x' }), topic: MUSHAF_TOPIC, from: TEACHER });
    emit({ bytes: new TextEncoder().encode('{'), topic: MUSHAF_TOPIC, from: TEACHER });
    expect(heard).not.toHaveBeenCalled();
    emit({ bytes: bytes({ t: 'goto', p: 3 }), topic: MUSHAF_TOPIC, from: TEACHER });
    expect(heard).toHaveBeenCalledWith({ t: 'goto', p: 3 }, TEACHER);
    off();
    emit({ bytes: bytes({ t: 'goto', p: 4 }), topic: MUSHAF_TOPIC, from: TEACHER });
    expect(heard).toHaveBeenCalledOnce();
  });
});
