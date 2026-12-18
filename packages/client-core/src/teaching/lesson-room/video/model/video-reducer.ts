import type { VideoMessageOf, VideoMessageType } from '@ab/shared/video';
import { open, pause, perm, play, seek, stop, sync, tick } from './video-handlers';
import { mayApply } from './video-permissions';
import type { VideoInput, VideoSender, VideoState } from './video.types';

type Handlers = {
  [T in VideoMessageType]: (
    state: VideoState,
    msg: VideoMessageOf<T>,
    at: { from: VideoSender; now: number; leadsHere?: boolean | undefined },
  ) => VideoState;
};

const HANDLERS: Handlers = {
  open,
  play,
  pause,
  seek,
  tick,
  stop,
  perm,
  sync,
  'sync-request': (state) => state,
};

function apply<T extends VideoMessageType>(
  state: VideoState,
  msg: VideoMessageOf<T> & { t: T },
  at: { from: VideoSender; now: number; leadsHere?: boolean | undefined },
): VideoState {
  const handler: Handlers[T] = HANDLERS[msg.t];
  return handler(state, msg, at);
}

/**
 * The video after one message. The receiver checks the sender's token role first; a message that
 * changes nothing returns the very same state.
 */
export function reduceVideo(state: VideoState, input: VideoInput): VideoState {
  const { msg, from, now, leadsHere } = input;
  if (!mayApply({ msg, from }, state)) return state;
  return apply(state, msg, { from, now, leadsHere });
}
