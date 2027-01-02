import type { Room, TrackPublishOptions } from 'livekit-client';
import { Dimensions } from 'react-native';
import { z } from 'zod';
import type { MicTurn } from '../../model/mic';
import { UPRIGHT_CAMERA } from '../../model/room-snapshot';
import type { LiveKitNative } from '../livekit-native';
import { facing, type Facing } from './native-local.schemas';
import type { LocalPorts } from './native-local.types';
import { quiet, turnOf } from './native-turn';

type Lk = LiveKitNative['lk'];

const otherSide = z
  .record(facing, facing)
  .readonly()
  .decode({ user: 'environment', environment: 'user' });

/** The phones are locked upright; a tablet may not keep to that. */
const named = (): TrackPublishOptions => {
  const { width, height } = Dimensions.get('screen');
  return height >= width ? { name: UPRIGHT_CAMERA } : {};
};

export const ownCamera = (lk: Lk, room: Room) =>
  room.localParticipant.getTrackPublication(lk.Track.Source.Camera)?.videoTrack;

/**
 * The side the phone really opened: one without a back camera opens its front one in its place. A
 * camera not opened yet starts in front.
 */
export const cameraSide = (lk: Lk, room: Room): Facing =>
  ownCamera(lk, room)?.mediaStreamTrack.getSettings().facingMode === 'environment'
    ? 'environment'
    : 'user';

/** One's own camera in the room: on, off, its other side, and the same one opened again. */
export function cameraControls({ lk }: Pick<LiveKitNative, 'lk'>, room: Room, ports: LocalPorts) {
  const { emit, over, steady } = ports;
  const me = () => room.localParticipant;
  const side = () => cameraSide(lk, room);
  /** Not turned off or left meanwhile, by the person or by the staff. */
  const wanted = () => me().isCameraEnabled && !over();
  return {
    setCamera: async (on: boolean): Promise<MicTurn> => {
      const turn = await me()
        .setCameraEnabled(on, { facingMode: side() }, named())
        // LiveKit may resolve with nothing published, so the camera itself is asked.
        .then((): MicTurn => (me().isCameraEnabled === on ? 'done' : 'failed'), turnOf);
      emit();
      return turn;
    },
    switchCamera: async (): Promise<MicTurn> => {
      const track = ownCamera(lk, room);
      if (!track) return 'done';
      const before = side();
      const open = async (facingMode: Facing) =>
        !wanted() || quiet(() => track.restartTrack({ facingMode }));
      // The picture changes here, sooner than the restart ends, and its mirror with it.
      track.on(lk.TrackEvent.Restarted, emit);
      const opened = (await open(otherSide[before])) || (await open(before));
      track.off(lk.TrackEvent.Restarted, emit);
      emit();
      return opened ? 'done' : 'failed';
    },
    /**
     * Android closes the camera of an app in the background, and gives it to another app that
     * opens it, without a word to this side: the track still reads as live. So it is not asked.
     */
    reviveCamera: async (): Promise<MicTurn> => {
      const track = ownCamera(lk, room);
      const taken = track?.mediaStreamTrack;
      await steady();
      // Over as well once LiveKit has opened it itself with a full reconnect.
      const due = () => wanted() && track?.mediaStreamTrack === taken;
      const open = async () => !track || !due() || quiet(() => track.restartTrack());
      return (await open()) || (await open()) || !due() ? 'done' : 'failed';
    },
  };
}
