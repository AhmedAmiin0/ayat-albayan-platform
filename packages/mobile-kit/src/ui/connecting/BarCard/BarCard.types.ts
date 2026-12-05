import type { BarPhase } from '../bar-phase';

export type ShownPhase = Exclude<BarPhase, 'hidden'>;

export interface BarCardProps {
  phase: ShownPhase;
  still: boolean;
  /** Side margin: 16 under the safe area; 0 under a title already in the screen's 16 pt column. */
  gutter: number;
}

export interface BarLook {
  bg: string;
  ink: string;
  dots: string;
}

export interface BarCardView {
  look: BarLook;
  title: string;
  /** The check-your-connection line, only after 10 s of connecting. */
  hint: string | null;
  label: string;
}
