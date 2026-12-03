import { useState } from 'react';
import {
  mediaProgress,
  mediaTime,
  atEnd,
  nextRate,
  type Rate,
  stepTo,
  voiceClock,
  VoiceRow,
} from '@ab/mobile-kit';
import { useVoicePlayback } from './use-voice-playback';

interface VoicePlaybackProps {
  id: string;
  url: string;
  kind: string;
  /** Never loaded (network, storage error, a codec the phone lacks): the bubble offers a retry. */
  onFail: () => void;
  onLongPress?: () => void;
}

export { LOAD_MS } from './use-voice-playback';

export function VoicePlayback({ id, url, kind, onFail, onLongPress }: VoicePlaybackProps) {
  const { player, status, start } = useVoicePlayback(id, url, onFail);
  const [rate, setRate] = useState<Rate>(1);

  const loaded = status.isLoaded && status.duration > 0;
  const seekTo = (seconds: number) => {
    if (loaded) void player.seekTo(seconds);
  };
  const toggle = () => {
    if (status.playing) {
      player.pause();
      return;
    }
    // At the end: from the start again, as WhatsApp.
    if (atEnd(status)) seekTo(0);
    start();
  };
  const cycle = () => {
    const next = nextRate(rate);
    setRate(next);
    player.setPlaybackRate(next);
  };
  return (
    <VoiceRow
      id={id}
      kind={kind}
      playing={status.playing}
      busy={!status.isLoaded || status.isBuffering}
      progress={mediaProgress(status.currentTime, status.duration)}
      clock={voiceClock(status)}
      onToggle={toggle}
      onLongPress={onLongPress}
      onSeek={(f) => seekTo(f * status.duration)}
      seek={
        loaded
          ? {
              now: status.currentTime,
              max: status.duration,
              text: `${mediaTime(status.currentTime)} / ${mediaTime(status.duration)}`,
              onStep: (delta) => seekTo(stepTo(status.currentTime, status.duration, delta)),
            }
          : undefined
      }
      speed={status.playing || status.currentTime > 0 ? { rate, onPress: cycle } : undefined}
    />
  );
}
