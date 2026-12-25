import { chatOpen, dropsChat, type RoomJoinResult } from '@ab/schedule';
import { useCallback, useRef } from 'react';
import { controlErrorText } from '@ab/web-kit/classroom/room/livekit/errors';
import type {
  DataPacketIn,
  DataSendOptions,
  MediaChoice,
  MediaDevice,
  ModeratedEvent,
  RoomClient,
  RoomPresence,
} from '@ab/web-kit/classroom/room/components/room-types';
import { requestScreenLock, useScreenAwake } from './screen-awake';
import { useAudioUnlock } from './use-audio-unlock';
import { useRoomConnection } from './use-room-connection';
import type { RoomController } from './use-room.types';

/**
 * Owns one client for the life of the component: connects on mount (with the device check's
 * `media` choice; none: the client's default, both on), disconnects on unmount.
 */
export function useRoom(
  join: RoomJoinResult,
  make: (join: RoomJoinResult) => RoomClient,
  media?: MediaChoice,
): RoomController {
  const data = useRef(new Set<(packet: DataPacketIn) => void>());
  const moderated = useRef(new Set<(e: ModeratedEvent) => void>());
  const presence = useRef(new Set<(e: RoomPresence) => void>());
  // A trial lesson has no text chat: chat-topic data is neither delivered nor sent.
  const chat = chatOpen(join);
  const wire = (c: RoomClient) => {
    const offData = c.onData((packet) => {
      if (!dropsChat(chat, packet.topic)) data.current.forEach((l) => l(packet));
    });
    const offModerated = c.onModerated((e) => moderated.current.forEach((l) => l(e)));
    const offPresence = c.onPresence((e) => presence.current.forEach((l) => l(e)));
    return () => {
      offData();
      offModerated();
      offPresence();
    };
  };
  const connection = useRoomConnection({ join, make, media, wire });
  const { client, snap, mediaTried, notes, setNotes, failure, reload } = connection;
  const audio = useAudioUnlock({ blocked: !snap.canPlayAudio, client, join });
  const awake = useScreenAwake({ status: snap.status, join, request: requestScreenLock });

  const run = useCallback(
    (job: (c: RoomClient) => Promise<void>, source: MediaDevice | 'share') => {
      const c = client.current;
      if (!c) return;
      setNotes([]);
      job(c).catch((error: unknown) => setNotes([controlErrorText(source, error)]));
    },
    [client, setNotes],
  );

  const attach = useCallback(
    (key: string, el: HTMLVideoElement) =>
      client.current?.attachVideo(key, el) ?? (() => undefined),
    [client],
  );

  const sendData = useCallback(
    (bytes: Uint8Array, opts: DataSendOptions) => {
      if (dropsChat(chat, opts.topic)) return;
      client.current?.sendData(bytes, opts).catch(() => undefined);
    },
    [chat, client],
  );
  const onData = useCallback((listener: (packet: DataPacketIn) => void) => {
    data.current.add(listener);
    return () => void data.current.delete(listener);
  }, []);

  const onModerated = useCallback((listener: (e: ModeratedEvent) => void) => {
    moderated.current.add(listener);
    return () => void moderated.current.delete(listener);
  }, []);

  const participants = useCallback(() => client.current?.participants() ?? [], [client]);
  const onPresence = useCallback((listener: (e: RoomPresence) => void) => {
    presence.current.add(listener);
    return () => void presence.current.delete(listener);
  }, []);

  return {
    snap,
    sendData,
    onData,
    sendControl: (message) => client.current?.sendControl(message) ?? Promise.resolve(),
    participants,
    onPresence,
    onModerated,
    setBoardTrack: (track) => run((c) => c.setBoardTrack(track), 'share'),
    attach,
    mediaTried,
    notes,
    failure,
    reload,
    audioFailed: audio.failed,
    toggleMic: () => run((c) => c.setMic(!c.snapshot().micOn), 'mic'),
    toggleCamera: () => run((c) => c.setCamera(!c.snapshot().camOn), 'cam'),
    toggleShare: () => run((c) => c.setShare(!c.snapshot().shareOn), 'share'),
    enableAudio: audio.play,
    leave: () => {
      awake.release();
      connection.leave();
    },
  };
}
