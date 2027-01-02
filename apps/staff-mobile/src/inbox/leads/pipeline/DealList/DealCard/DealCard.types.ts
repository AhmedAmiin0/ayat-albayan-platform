import type { DealCard } from '@ab/shared';
import type { Ref } from 'react';
import type { View } from 'react-native';

export interface DealCardProps {
  card: DealCard;
  /** The server's now: the age of the last message counts from it. */
  now: Date;
  /** False while nobody can assign: no initial and no «no owner» line. */
  ownersShown: boolean;
  canMove: boolean;
  /** Dimmed while its move waits for the server. */
  busy: boolean;
  onMove: (card: DealCard) => void;
  ref?: Ref<View>;
}
