import {
  createCameraVideoTrack,
  createMicrophoneAudioTrack,
  type ICameraVideoTrack,
  type IMicrophoneAudioTrack,
} from 'agora-rtc-sdk-ng/esm';
import type { MediaDevice, MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';
import { localDevice } from './local-device';
import type { DeviceKit, DevicePorts, LocalMedia } from './media.types';

const microphone: DeviceKit<IMicrophoneAudioTrack> = {
  create: (microphoneId) =>
    createMicrophoneAudioTrack({
      AEC: true,
      AGC: true,
      ANS: true,
      ...(microphoneId && { microphoneId }),
    }),
  // Kept open while muted, so that speaking again is instant.
  turn: (track, on) => track.setMuted(!on),
};

/** 848 × 480 at 15 frames, the tiles' shape: Agora counts a larger picture as more minutes. */
const CAMERA_480P = '480p_8';

const webcam: DeviceKit<ICameraVideoTrack> = {
  create: (cameraId) =>
    createCameraVideoTrack({ encoderConfig: CAMERA_480P, ...(cameraId && { cameraId }) }),
  // Really closed while off: the camera's light must go out.
  turn: (track, on) => track.setEnabled(on),
};

async function attempt(device: MediaDevice, start: () => Promise<void>): Promise<MediaFailure[]> {
  try {
    await start();
    return [];
  } catch (error) {
    return [{ device, error }];
  }
}

export function createLocalMedia(
  ports: DevicePorts,
): LocalMedia<IMicrophoneAudioTrack, ICameraVideoTrack> {
  const mic = localDevice(microphone, ports);
  const camera = localDevice(webcam, ports);
  return {
    mic,
    camera,
    start: async (choice) => [
      ...(choice.mic ? await attempt('mic', () => mic.set(true, choice.micId)) : []),
      ...(choice.cam ? await attempt('cam', () => camera.set(true, choice.camId)) : []),
    ],
    close: () => {
      mic.close();
      camera.close();
    },
  };
}
