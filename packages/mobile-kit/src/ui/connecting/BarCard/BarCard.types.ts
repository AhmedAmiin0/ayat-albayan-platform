import type { BarPhase } from '../bar-phase';

export type ShownPhase = Exclude<BarPhase, 'hidden'>;

export interface BarCardProps {
  phase: ShownPhase;
  still: boolean;
  /** Side margin: 16 under the safe area; 0 under a title already in the screen's 16 pt column. */
  gutter: number;
}
