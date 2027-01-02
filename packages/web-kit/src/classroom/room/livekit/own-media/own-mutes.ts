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
  let selfDepth = 0;

  const watch = ({ source, track }: LocalTrackPublication) => {
    const own = SOURCES.get(source);
    if (!own) return;
    track?.on(TrackEvent.Ended, () => void ended.add(own));
    track?.on(TrackEvent.Restarted, () => void ended.delete(own));
  };
  const muted = (pub: Muted, who: Who) => {
    const own = SOURCES.get(pub.source ?? '');
    if (!who.isLocal || selfDepth > 0 || !own) return;
    if (ended.delete(own)) lost.emit(own.device);
    else staff.emit({ source: own.source });
  };
  room.on(RoomEvent.LocalTrackPublished, watch);
  room.on(RoomEvent.TrackMuted, muted);

  return {
    self: async (job) => {
      selfDepth += 1;
      try {
        await job();
      } finally {
        selfDepth -= 1;
      }
    },
    onStaff: staff.on,
    onLost: lost.on,
  };
}
