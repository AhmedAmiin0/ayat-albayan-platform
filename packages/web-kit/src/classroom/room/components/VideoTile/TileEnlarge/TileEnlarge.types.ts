import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

export interface TileEnlargeProps {
  tile: TileView;
  /** The tile's spoken name. */
  name: string;
  enlarge: { focused: string | null; toggle: (key: string) => void } | undefined;
}
