import { roomEventNameSchema, type RoomJoinResult } from '@ab/schedule';
import { useRef } from 'react';
import { z } from 'zod';
import type { MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';
import { reportRoomEvent } from '@ab/web-kit/classroom/room/livekit/room-events';
import { mediaDeviceSchema } from './device-trouble.schemas';
import { faultName } from './media-fault';

const howSchema = z.enum(['failed', 'lost']);

const EVENTS = z
  .record(mediaDeviceSchema, z.record(howSchema, roomEventNameSchema))
  .readonly()
  .decode({
    mic: { failed: 'microphone_failed', lost: 'microphone_lost' },
    cam: { failed: 'camera_failed', lost: 'camera_lost' },
  });

export type TraceDevice = (how: z.infer<typeof howSchema>, failure: MediaFailure) => void;

/**
 * Traces a device that failed or was lost with the error's name alone, each once in a room: a
 * refused button pressed again and again must not use up the trace's limit.
 */
export function useDeviceTrace(join: Pick<RoomJoinResult, 'room' | 'token' | 'role'>): TraceDevice {
  const sent = useRef(new Set<string>());
  return (how, { device, error }) => {
    const event = EVENTS[device][how];
    const reason = faultName(error);
    const line = `${event} ${reason}`;
    if (sent.current.has(line)) return;
    sent.current.add(line);
    reportRoomEvent(join, event, reason);
  };
}
