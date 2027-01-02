import { Track, VideoPresets, type LocalVideoTrack, type Room } from 'livekit-client';
import { sideOf } from './camera-side';
import { isHandheld } from './handheld';
import type { CameraSide, CameraTurn } from './own-media.types';

const OTHER = { user: 'environment', environment: 'user' } as const satisfies Record<
  CameraSide,
  CameraSide
>;

async function countCameras(): Promise<number> {
  const all = await navigator.mediaDevices.enumerateDevices();
  return all.filter(({ kind }) => kind === 'videoinput').length;
}

/**
 * Turns one's own camera from the front to the back and again. livekit-client keeps the side asked
 * for last, so a camera closed and opened again stays on it.
 */
export function cameraTurn(
  { localParticipant: me }: Pick<Room, 'localParticipant'>,
  changed: () => void,
): CameraTurn {
  let cameras = 0;
  let busy = false;
  let turning = Promise.resolve();
  const setBusy = (next: boolean) => {
    busy = next;
    changed();
  };
  const reopen = async () => {
    await me.setCameraEnabled(false);
    await me.setCameraEnabled(true).catch(() => undefined);
  };
  const toOther = async (track: LocalVideoTrack) => {
    setBusy(true);
    try {
      const facingMode = OTHER[sideOf(track.mediaStreamTrack)];
      await track.restartTrack({ facingMode, resolution: VideoPresets.h720.resolution });
    } catch (error) {
      // The camera of before is stopped by now: closed and opened, it comes back on its side.
      await reopen();
      throw error;
    } finally {
      setBusy(false);
    }
  };
  return {
    state: () => {
      if (cameras < 2 || !isHandheld(navigator)) return 'none';
      return busy ? 'busy' : 'ready';
    },
    count: async () => {
      cameras = await countCameras().catch(() => 0);
      changed();
    },
    turn: async () => {
      const track = me.getTrackPublication(Track.Source.Camera)?.videoTrack;
      if (!track || !me.isCameraEnabled || busy) return;
      turning = toOther(track);
      await turning;
    },
    // Closed while it turns, livekit-client would still open the other side, with its light on.
    after: (job) => (busy ? turning.then(job, job) : job()),
  };
}
