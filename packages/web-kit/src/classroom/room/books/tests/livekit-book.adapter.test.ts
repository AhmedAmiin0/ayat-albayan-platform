import { BOOK_TOPIC } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import type { DataPacketIn, RoomPresence } from '@ab/web-kit/classroom/room/components/room-types';
import { livekitBookPort } from '@ab/web-kit/classroom/room/books/livekit-book.adapter';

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
  const onPresence = (_l: (e: RoomPresence) => void) => () => undefined;
  const participants = () => [TEACHER];
  return { room: { sendData, onData, participants, onPresence }, sendData, emit };
}

describe('livekit book adapter', () => {
  it('sends on the book topic, to some identities when asked', () => {
    const { room, sendData } = fakeRoom();
    const port = livekitBookPort(room);
    port.send({ t: 'goto', p: 2 });
    port.send({ t: 'sync-request' }, ['s-1']);
    expect(sendData).toHaveBeenNthCalledWith(1, bytes({ t: 'goto', p: 2 }), { topic: BOOK_TOPIC });
    expect(sendData).toHaveBeenNthCalledWith(2, bytes({ t: 'sync-request' }), {
      topic: BOOK_TOPIC,
      to: ['s-1'],
    });
  });

  it('hears only its own topic, with the sender from the transport', () => {
    const { room, emit } = fakeRoom();
    const heard = vi.fn();
    livekitBookPort(room).subscribe(heard);
    emit({ bytes: bytes({ t: 'goto', p: 2 }), topic: 'mushaf', from: TEACHER });
    emit({ bytes: bytes({ t: 'goto', p: 3 }), topic: BOOK_TOPIC, from: TEACHER });
    expect(heard).toHaveBeenCalledExactlyOnceWith({ t: 'goto', p: 3 }, TEACHER);
  });

  it('lists who is already in the room', () => {
    const { room } = fakeRoom();
    const seen = vi.fn();
    livekitBookPort(room).presence(seen);
    expect(seen).toHaveBeenCalledWith({ t: 'here', who: TEACHER });
  });
});
