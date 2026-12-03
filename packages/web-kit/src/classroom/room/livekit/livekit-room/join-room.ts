import type { Room } from 'livekit-client';
import type { MediaChoice, MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';
import type { JoinTarget } from './join-room.types';

async function attempt(
  device: MediaFailure['device'],
  on: () => Promise<unknown>,
): Promise<MediaFailure[]> {
  try {
    await on();
    return [];
  } catch (error) {
    return [{ device, error }];
  }
}

/** Mic, then camera: each that fails is reported, and the other still starts. */
async function startMedia(room: Room, media: MediaChoice): Promise<MediaFailure[]> {
  const me = room.localParticipant;
  const mic = { deviceId: media.micId };
  const cam = { deviceId: media.camId };
  return [
    ...(media.mic ? await attempt('mic', () => me.setMicrophoneEnabled(true, mic)) : []),
    ...(media.cam ? await attempt('cam', () => me.setCameraEnabled(true, cam)) : []),
  ];
}

/** Only what the device check left on starts (staff: both); a chosen device is asked for by id. */
export async function joinRoom(room: Room, target: JoinTarget): Promise<MediaFailure[]> {
  await room.connect(target.url, target.token);
  room.startAudio().catch(() => undefined);
  return startMedia(room, target.media);
}
