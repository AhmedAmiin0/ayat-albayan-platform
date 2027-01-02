import type { Room } from 'livekit-client';
import type { JoinTurns, MicTurn } from '../../model/mic';
import type { MediaWish } from '../../model/room-types';
import type { LiveKitNative } from '../livekit-native';
import { cameraControls } from './native-camera';
import type { LocalPorts } from './native-local.types';
import { quiet, turnOf } from './native-turn';

/** One's own microphone, camera and screen in the room, and the front ↔ back camera. */
export function localControls(n: Pick<LiveKitNative, 'lk'>, room: Room, ports: LocalPorts) {
  const { emit, over } = ports;
  const me = () => room.localParticipant;
  let sharing = false;
  const camera = cameraControls(n, room, ports);
  const turnMic = (on: boolean): Promise<MicTurn> =>
    me()
      .setMicrophoneEnabled(on)
      .then(
        // LiveKit may resolve with nothing published, so the microphone itself is asked.
        () => (me().isMicrophoneEnabled === on ? 'done' : 'failed'),
        turnOf,
      );
  return {
    /** The room may be over once the microphone has started: then no camera behind it. */
    start: async (media: MediaWish): Promise<JoinTurns> => {
      const mic = media.mic ? await turnMic(true) : 'done';
      const cam = media.cam && !over() ? await camera.setCamera(true) : 'done';
      return { mic, cam };
    },
    setMic: async (on: boolean) => {
      const turn = await turnMic(on);
      emit();
      return turn;
    },
    asking: () => sharing,
    setScreenShare: async (on: boolean) => {
      sharing = on;
      const done = await quiet(() => me().setScreenShareEnabled(on));
      sharing = false;
      emit();
      return done;
    },
    ...camera,
  };
}
