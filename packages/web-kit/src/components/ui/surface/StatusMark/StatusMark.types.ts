import type { Tone } from '@ab/money';

export type Look = 'pill' | 'dot';

export interface StatusMarkProps {
  tone: Tone;
  label: string;
  /** A dot whose state just turned on pops in once. */
  live?: boolean;
  className?: string;
}
