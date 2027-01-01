import type { Room } from 'livekit-client';
import { z } from 'zod';
import type { MicTurn } from '../model/mic';
import type { MediaWish } from '../model/room-types';
import type { LiveKitNative } from './livekit-native';

/** A device that cannot turn on (refused, busy) stays off: never a failed join or a thrown tap. */
const quiet = async (on: () => Promise<unknown>): Promise<boolean> =>
  on().then(
    () => true,
    () => false,
  );

/** The WebRTC fork rejects a refused permission with its own object, not an Error. */
const refusal = z.object({
  name: z.enum(['SecurityError', 'NotAllowedError']),
});

const turnOf = (e: unknown): MicTurn => (refusal.safeParse(e).success ? 'refused' : 'failed');

/** One's own microphone, camera and screen in the room, and the front ↔ back camera. */
export function localControls({ lk }: Pick<LiveKitNative, 'lk'>, room: Room, emit: () => void) {
  let front = true;
  const me = () => room.localParticipant;
  const facing = () => (front ? 'user' : 'environment');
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
    start: async (media: MediaWish, over: () => boolean): Promise<MicTurn> => {
      front = true;
      const mic = media.mic ? await turnMic(true) : 'done';
      if (media.cam && !over())
        await quiet(() => me().setCameraEnabled(true, { facingMode: facing() }));
      return mic;
    },
    setMic: async (on: boolean) => {
      const turn = await turnMic(on);
      emit();
      return turn;
    },
    setCamera: async (on: boolean) => {
      const turn = await me()
        .setCameraEnabled(on, { facingMode: facing() })
        .then((): MicTurn => 'done', turnOf);
      emit();
      return turn;
    },
    setScreenShare: async (on: boolean) => {
      const done = await quiet(() => me().setScreenShareEnabled(on));
      emit();
      return done;
    },
    switchCamera: async () => {
      const track = me().getTrackPublication(lk.Track.Source.Camera)?.videoTrack;
      const next = front ? 'environment' : 'user';
      if (track && (await quiet(() => track.restartTrack({ facingMode: next })))) front = !front;
      emit();
      return front;
    },
  };
}
