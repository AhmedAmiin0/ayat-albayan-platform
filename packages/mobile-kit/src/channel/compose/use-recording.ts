import { useState } from 'react';
import { useChannelMedia, type ChannelRecorder } from '../media-port';
import { useElapsed } from './use-elapsed';

/**
 * Without a recorder in this app, `available` is false. A finished note goes to `onStop` as a
 * picker does, so a file the phone cannot read is an error there and never a lost note.
 */
export function useRecording(onStop: (note: ChannelRecorder['stop']) => void) {
  const recorder = useChannelMedia().recorder;
  const [on, setOn] = useState(false);
  const ms = useElapsed(on, recorder?.elapsedMs);
  const start = async () => {
    const started = (await recorder?.start().catch(() => false)) ?? false;
    setOn(started);
  };
  const stop = () => {
    setOn(false);
    if (recorder) onStop(recorder.stop);
  };
  const cancel = () => {
    setOn(false);
    recorder?.cancel();
  };
  return {
    available: recorder !== undefined,
    on,
    ms,
    start: () => void start(),
    stop,
    cancel,
  };
}
