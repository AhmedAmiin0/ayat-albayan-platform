import { RoomEvent, TrackEvent, type LocalTrackPublication, type Room } from 'livekit-client';
import { channel } from '@ab/web-kit/classroom/room/engine/channel';
import type { ModeratedEvent } from '@ab/web-kit/classroom/room/components/room-types';
import type { OwnMutes, OwnSource } from './own-media.types';

const SOURCES: ReadonlyMap<string, OwnSource> = new Map([
  ['microphone', { source: 'microphone', device: 'mic' }],
  ['camera', { source: 'camera', device: 'cam' }],
]);

interface Muted {
  source?: string | undefined;
}
interface Who {
  isLocal?: boolean | undefined;
}

/**
 * Who closed one's own microphone or camera. A server mute, a press and a device that stopped all
 * arrive as TrackMuted: outside `self` it is the staff's, unless the device's track had ended,
 * which livekit-client mutes itself once it could not open it again.
 */
export function watchOwnMutes(room: Pick<Room, 'on'>): OwnMutes {
  const staff = channel<ModeratedEvent>();
  const lost = channel<OwnSource['device']>();
  const ended = new Set<OwnSource>();
  const own = { mic: 0, cam: 0 };

  const watch = ({ source, track }: LocalTrackPublication) => {
    const mine = SOURCES.get(source);
    if (!mine) return;
    track?.on(TrackEvent.Ended, () => void ended.add(mine));
    track?.on(TrackEvent.Restarted, () => void ended.delete(mine));
  };
  const muted = (pub: Muted, who: Who) => {
    const mine = SOURCES.get(pub.source ?? '');
    if (!who.isLocal || !mine || own[mine.device] > 0) return;
    if (ended.delete(mine)) lost.emit(mine.device);
    else staff.emit({ source: mine.source });
  };
  room.on(RoomEvent.LocalTrackPublished, watch);
  room.on(RoomEvent.TrackMuted, muted);

  return {
    self: async (device, job) => {
      own[device] += 1;
      try {
        await job();
      } finally {
        own[device] -= 1;
      }
    },
    onStaff: staff.on,
    onLost: lost.on,
  };
}
