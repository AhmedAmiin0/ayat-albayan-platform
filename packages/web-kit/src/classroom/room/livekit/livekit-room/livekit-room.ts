import { Room } from 'livekit-client';
import { boardSharer } from '@ab/web-kit/classroom/room/livekit/livekit-board-share';
import { listenData, sendData } from '@ab/web-kit/classroom/room/livekit/livekit-data';
import { watchModeration } from '@ab/web-kit/classroom/room/livekit/livekit-moderated';
import { attachTrack } from '@ab/web-kit/classroom/room/livekit/media-attach';
import { BOTH_ON, type RoomClient } from '@ab/web-kit/classroom/room/components/room-types';
import { joinRoom } from './join-room';
import { watchRoom } from './room-events';
import { roomHub } from './room-hub';

/**
 * The real client: one livekit-client Room behind the RoomClient interface (ported from
 * tools/livekit/join.html).
 */
export function createLivekitRoom(): RoomClient {
  const room = new Room({ adaptiveStream: true, dynacast: true });
  const hub = roomHub(room);
  watchRoom(room, hub);
  const setBoard = boardSharer(room);
  const moderation = watchModeration(room);

  return {
    async connect(url, token, media = BOTH_ON) {
      const failures = await joinRoom(room, { url, token, media });
      hub.setStatus('connected');
      return failures;
    },
    disconnect: () => void room.disconnect(),
    snapshot: () => hub.last(),
    subscribe: (listener) => hub.subscribe(listener),
    setMic: (on) =>
      moderation.self(async () => {
        await room.localParticipant.setMicrophoneEnabled(on);
      }),
    setCamera: (on) =>
      moderation.self(async () => {
        await room.localParticipant.setCameraEnabled(on);
      }),
    onModerated: (listener) => moderation.on(listener),
    setShare: async (on) => {
      if (on && hub.last().boardShareOn) await setBoard(null);
      await room.localParticipant.setScreenShareEnabled(on);
      hub.emit();
    },
    setBoardTrack: async (track) => {
      await setBoard(track);
      hub.emit();
    },
    sendData: (bytes, opts) => sendData(room, bytes, opts),
    onData: (listener) => listenData(room, listener),
    startAudio: async () => {
      await room.startAudio();
      hub.emit();
    },
    attachVideo: (tileKey, el) => attachTrack(room, tileKey, el),
  };
}
