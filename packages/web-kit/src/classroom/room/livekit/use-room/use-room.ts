import { chatOpen, dropsChat, type RoomJoinResult } from '@ab/schedule';
import { useCallback, useState } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { shareErrorText } from '@ab/web-kit/classroom/room/livekit/errors';
import { useDeviceTroubles, useStaffClosed } from '@ab/web-kit/classroom/room/device-trouble';
import type {
  DataSendOptions,
  MediaDevice,
  RoomClient,
} from '@ab/web-kit/classroom/room/components/room-types';
import { requestScreenLock, useScreenAwake } from './screen-awake';
import { useAudioUnlock } from './use-audio-unlock';
import { usePressedDevices } from './use-pressed-devices';
import { useRoomConnection } from './use-room-connection';
import { useRoomWires } from './use-room-wires';
import type { RoomController, RoomOptions } from './use-room.types';

/**
 * Owns one client for the life of the component: connects on mount, disconnects on unmount.
 */
export function useRoom(
  join: RoomJoinResult,
  make: () => RoomClient,
  options: RoomOptions = {},
): RoomController {
  // A trial lesson has no text chat: chat-topic data is neither delivered nor sent.
  const chat = chatOpen(join);
  const [notes, setNotes] = useState<string[]>([]);
  const trouble = useDeviceTroubles(join);
  const staff = useStaffClosed();
  const wires = useRoomWires({
    chat,
    onModerated: staff.add,
    onFailed: trouble.failed,
    onLost: trouble.lost,
    onSnap: (next) => {
      trouble.seen(next);
      staff.seen(next);
    },
  });
  const devices = usePressedDevices({ room: join.room, ...options });
  const connection = useRoomConnection({
    join,
    make,
    wire: wires.wire,
    startWith: devices.over,
    ...options,
  });
  const { client, snap, failure, reload } = connection;
  const audio = useAudioUnlock({ blocked: !snap.canPlayAudio, client, join });
  const awake = useScreenAwake({ status: snap.status, join, request: requestScreenLock });

  const run = (job: (c: RoomClient) => void) => {
    setNotes([]);
    if (client.current) job(client.current);
  };
  const press = (device: MediaDevice) =>
    run((c) => {
      trouble.forget(device);
      staff.forget(device);
      devices.toggle(device, c).catch((error: unknown) => trouble.failed({ device, error }));
    });
  const share = (job: (c: RoomClient) => Promise<void>) =>
    run((c) => {
      job(c).catch((error: unknown) => setNotes([shareErrorText(error)]));
    });
  const notTurned = (c: RoomClient, error: unknown) => {
    const failure = { device: 'cam', error } as const;
    if (c.snapshot().camOn) {
      trouble.trace('failed', failure);
      setNotes([t.classroom.error.cam_turn]);
    } else trouble.failed(failure);
  };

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
  const participants = useCallback(() => client.current?.participants() ?? [], [client]);

  return {
    snap,
    sendData,
    onData: wires.onData,
    participants,
    onPresence: wires.onPresence,
    setBoardTrack: (track) => share((c) => c.setBoardTrack(track)),
    attach,
    notes,
    troubles: trouble.troubles,
    retryDevices: () => trouble.troubles.forEach(({ device }) => press(device)),
    closeTroubles: trouble.close,
    staffClosed: staff.devices,
    forgetStaffClosed: staff.forget,
    failure,
    reload,
    audioFailed: audio.failed,
    toggleMic: () => press('mic'),
    toggleCamera: () => press('cam'),
    turnCamera: () => run((c) => void c.turnCamera().catch((e: unknown) => notTurned(c, e))),
    toggleShare: () => share((c) => c.setShare(!c.snapshot().shareOn)),
    enableAudio: audio.play,
    leave: () => {
      awake.release();
      connection.leave();
    },
  };
}
