import { VIDEO_TOPIC } from '@ab/shared/video';
import { describe, expect, it, vi } from 'vitest';
import type { DataPacketIn } from '@ab/web-kit/classroom/room/components/room-types';
import { livekitVideoPort } from '@ab/web-kit/classroom/room/video/livekit-video.adapter';

const TEACHER = { identity: 't-1', role: 'teacher' as const };
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

describe('livekit video adapter', () => {
  it('sends on the video topic and hears only that topic', () => {
    const listeners = new Set<(packet: DataPacketIn) => void>();
    const sendData = vi.fn();
    const room = {
      sendData,
      onData: (l: (packet: DataPacketIn) => void) => {
        listeners.add(l);
        return () => void listeners.delete(l);
      },
      participants: () => [TEACHER],
      onPresence: () => () => undefined,
    };
    const port = livekitVideoPort(room);
    port.send({ t: 'stop' }, ['s-1']);
    expect(sendData).toHaveBeenCalledWith(bytes({ t: 'stop' }), {
      topic: VIDEO_TOPIC,
      to: ['s-1'],
    });
    const heard = vi.fn();
    port.subscribe(heard);
    listeners.forEach((l) => l({ bytes: bytes({ t: 'stop' }), topic: 'mushaf', from: TEACHER }));
    listeners.forEach((l) => l({ bytes: bytes({ t: 'stop' }), topic: VIDEO_TOPIC, from: TEACHER }));
    expect(heard).toHaveBeenCalledExactlyOnceWith({ t: 'stop' }, TEACHER);
    const seen = vi.fn();
    port.presence(seen);
    expect(seen).toHaveBeenCalledWith({ t: 'here', who: TEACHER });
  });
});
