import { useState } from 'react';
import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { space } from '../../../theme';
import { gridRows, type GridRow, type GridSpace } from '../../model/room-grid';
import type { RoomTile } from '../../model/room-types';
import type { TileActions } from '../ParticipantTile';
import type { ParticipantGridProps } from './ParticipantGrid.types';

const GAP = space[2];

/** What the grid has. Before it is laid out: the square that the rest of a phone's room leaves. */
function useGridSpace() {
  const { width } = useWindowDimensions();
  const [size, setSize] = useState({ width, height: width });
  return {
    room: { width: size.width - 2 * GAP, height: size.height, gap: GAP } satisfies GridSpace,
    onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
      const { layout } = nativeEvent;
      setSize({ width: layout.width, height: layout.height });
    },
  };
}

const alone = (tile: RoomTile): GridRow[] => [
  { key: tile.key, tiles: [tile], stacked: false, flex: 1 },
];

export function useParticipantGrid({
  tiles,
  actions,
}: Pick<ParticipantGridProps, 'tiles' | 'actions'>) {
  const [zoomed, setZoomed] = useState<string | null>(null);
  const { room, onLayout } = useGridSpace();
  // Any tile this viewer taps goes big: the teacher, oneself or a shared screen (docs/78).
  const big = tiles.find((x) => x.key === zoomed);
  const tileActions: TileActions = {
    ...actions,
    zoomed: big ? big.key : null,
    zoom: (key) => setZoomed((was) => (was === key ? null : key)),
  };
  return {
    big,
    gap: GAP,
    onLayout,
    rows: big ? alone(big) : gridRows(tiles, room),
    waiting: !big && tiles.filter((x) => !x.screen).length <= 1,
    tileActions,
    back: () => setZoomed(null),
  };
}
