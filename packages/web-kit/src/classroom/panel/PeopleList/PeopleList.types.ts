import type { AppSide } from '@ab/catalog';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

export interface PeopleListProps {
  tiles: TileView[];
  variant: AppSide;
}
