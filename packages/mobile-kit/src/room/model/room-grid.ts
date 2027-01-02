import type { RoomTile } from './room-types';

export interface GridSpace {
  width: number;
  height: number;
  gap: number;
}

/** Tiles drawn beside each other, or one over the other. */
export interface GridRow {
  /** Kept as people come and go, so that a tile that stays in its row is not drawn anew. */
  key: string;
  tiles: RoomTile[];
  stacked: boolean;
  /** Its part of the height, where a row of cameras is one. */
  flex: number;
}

const SCREEN_FLEX = 2;
/** Side by side only for a real gain: two near layouts would turn with every small change. */
const REAL_GAIN = 1.05;

const ORDER: readonly ((tile: RoomTile) => boolean)[] = [(t) => t.screen, (t) => !t.local];

/**
 * Shared screens first (viewing only), then the others, then oneself last: the others matter most.
 */
export function orderTiles(tiles: readonly RoomTile[]): RoomTile[] {
  const rank = (t: RoomTile) => [...ORDER, () => true].findIndex((is) => is(t));
  return [...tiles].sort((a, b) => rank(a) - rank(b));
}

/** How much of a picture shows in a tile that it fills: the rest is cut. */
const shownOf = (picture: number, tile: number) =>
  Math.min(picture, tile) / Math.max(picture, tile);

/** The shape of each of two tiles under that many shared screens. */
function pairTile(stacked: boolean, screens: number, { width, height, gap }: GridSpace): number {
  const rows = stacked ? 2 : 1;
  const free = height - gap * (screens + rows - 1);
  const tileHeight = free / (screens * SCREEN_FLEX + rows);
  return (stacked ? width : (width - gap) / 2) / tileHeight;
}

/**
 * Two people: as the picture that is cut most shows more of itself. Upright phones stand beside
 * each other, wide pictures stack; so do two with no picture, and any whose size is not known.
 */
function stacks(pair: readonly RoomTile[], screens: number, space: GridSpace): boolean {
  const pictures = pair.flatMap(({ video, ratio }) => (video && ratio ? [ratio] : []));
  const least = (stacked: boolean) => {
    const shape = pairTile(stacked, screens, space);
    return Math.min(1, ...pictures.map((picture) => shownOf(picture, shape)));
  };
  return least(true) * REAL_GAIN >= least(false);
}

/**
 * The tiles in rows: a shared screen takes a whole one, twice as high. One or two people share one,
 * so that the two keep their place when it turns; more stand in twos.
 */
export function gridRows(tiles: readonly RoomTile[], space: GridSpace): GridRow[] {
  const ordered = orderTiles(tiles);
  const screens = ordered.filter((t) => t.screen);
  const cams = ordered.filter((t) => !t.screen);
  const rows = screens.map((t): GridRow => ({
    key: t.key,
    tiles: [t],
    stacked: false,
    flex: SCREEN_FLEX,
  }));
  const stacked = cams.length === 2 && stacks(cams, screens.length, space);
  for (let i = 0; i < cams.length; i += 2) {
    const key = `people-${String(i / 2)}`;
    rows.push({ key, tiles: cams.slice(i, i + 2), stacked, flex: stacked ? 2 : 1 });
  }
  return rows;
}
