import type { GifItem } from '@ab/shared';

export interface GifCellProps {
  gif: GifItem;
  onPick: (gif: GifItem) => void;
}
