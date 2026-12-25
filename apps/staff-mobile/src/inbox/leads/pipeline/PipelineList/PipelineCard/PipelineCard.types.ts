import type { PipelineCard } from '@ab/shared';
import type { Ref } from 'react';
import type { View } from 'react-native';
import type { PipelineClock } from '@/inbox/leads/pipeline/pipeline.types';

export interface PipelineCardProps {
  card: PipelineCard;
  clock: PipelineClock;
  /** False while nobody can assign: no initial and no «no owner» line. */
  ownersShown: boolean;
  canMove: boolean;
  /** inbox.read and a number: the chat button opens the chat. */
  canChat: boolean;
  /** Dimmed while its move waits for the server. */
  busy: boolean;
  onMove: (card: PipelineCard) => void;
  onChat: (card: PipelineCard) => void;
  ref?: Ref<View>;
}
