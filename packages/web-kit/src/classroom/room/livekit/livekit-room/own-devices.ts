import type { Room } from 'livekit-client';
import type { MediaChoice, MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';

const attempt = async (
  device: MediaFailure['device'],
  on: () => Promise<unknown>,
): Promise<MediaFailure[]> => {
  try {
    await on();
    return [];
  } catch (error) {
    return [{ device, error }];
  }
};

/**
 * One's own microphone and camera. `start` opens what the page chose once the room is connected.
 * What was closed since the join began stays closed, also while the microphone's question is up.
 */
export function ownDevices({ localParticipant: me }: Pick<Room, 'localParticipant'>) {
  const closed = { mic: false, cam: false };
  return {
    setMic: async (on: boolean) => {
      closed.mic = !on;
      await me.setMicrophoneEnabled(on);
    },
    setCamera: async (on: boolean) => {
      closed.cam = !on;
      await me.setCameraEnabled(on);
    },
    // Only what the device check left on (staff: both); a chosen device is asked for by id.
    start: async (media: MediaChoice): Promise<MediaFailure[]> => {
      const mic = { deviceId: media.micId };
      const cam = { deviceId: media.camId };
      return [
        ...(media.mic && !closed.mic
          ? await attempt('mic', () => me.setMicrophoneEnabled(true, mic))
          : []),
        ...(media.cam && !closed.cam
          ? await attempt('cam', () => me.setCameraEnabled(true, cam))
          : []),
      ];
    },
  };
}
