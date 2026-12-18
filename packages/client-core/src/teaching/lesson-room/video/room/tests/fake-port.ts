import type { VideoMessage } from '@ab/shared/video';
import type { PresenceListener } from '../../../mushaf/room';
import type { VideoListener, VideoRoomPort } from '../video-room.port';
import type { VideoSender } from '../../model';

export interface Sent {
  msg: VideoMessage;
  to?: string[] | undefined;
}

/** A port whose room is scripted by the test: who is here, what arrives, what was sent. */
export interface FakePort {
  port: VideoRoomPort;
  sent: Sent[];
  hear: (msg: VideoMessage, from: VideoSender) => void;
  presence: (t: 'joined' | 'left', who: VideoSender) => void;
}

export function fakePort(here: VideoSender[] = []): FakePort {
  const sent: Sent[] = [];
  const listeners = new Set<VideoListener>();
  const watchers = new Set<PresenceListener>();
  const port: VideoRoomPort = {
    send: (msg, to) => void sent.push({ msg, to }),
    subscribe: (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    presence: (l) => {
      here.forEach((who) => l({ t: 'here', who }));
      watchers.add(l);
      return () => void watchers.delete(l);
    },
  };
  const hear = (msg: VideoMessage, from: VideoSender) => listeners.forEach((l) => l(msg, from));
  const presence = (t: 'joined' | 'left', who: VideoSender) =>
    watchers.forEach((w) => w({ t, who }));
  return { port, sent, hear, presence };
}
