import { resumeAt } from '@ab/client-core';
import { space, useTheme } from '../../../../theme';
import { raisedCard } from '../../../surface/surface';
import { useResumeMap } from '../use-resume';
import type { AudioPlayerProps, AudioPlayerView } from './AudioPlayer.types';
import { usePlayerEngine } from './use-player-engine';

const CARD_RADIUS = 16;

export function useAudioPlayer(props: AudioPlayerProps): AudioPlayerView {
  const { color } = useTheme();
  const from = resumeAt(useResumeMap(), props.id);
  const player = usePlayerEngine({ ...props, startAt: from });
  return {
    player,
    from,
    failed: player.state.status === 'failed',
    card: [raisedCard(color, CARD_RADIUS), { padding: space[4], gap: 14 }],
  };
}
