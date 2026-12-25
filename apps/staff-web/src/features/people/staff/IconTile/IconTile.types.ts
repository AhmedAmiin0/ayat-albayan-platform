import type { IconName } from '@ab/web-kit';

/** `quiet` while what the row stands for is off, `raised` on a tinted card. */
export type TileTone = 'soft' | 'quiet' | 'raised';

export interface IconTileProps {
  name: IconName;
  tone?: TileTone;
}
