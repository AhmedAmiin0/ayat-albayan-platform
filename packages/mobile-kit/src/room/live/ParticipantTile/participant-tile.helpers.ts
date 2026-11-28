import type { RoomTile } from '../../model/room-types';
import { t } from '../../../lib/i18n/i18n';

export function tileName(tile: RoomTile): string {
  if (tile.screen) return t.classroom.screenOf.replace('{name}', tile.name);
  return tile.local ? t.classroom.you : tile.name;
}

export function tileLabel(tile: RoomTile, name: string): string {
  const parts = [
    name,
    tile.role && !tile.screen ? t.classroom.roles[tile.role] : null,
    !tile.micOn && !tile.screen ? t.classroom.muted : null,
    tile.speaking ? t.classroom.speaking : null,
  ];
  return parts.filter((x) => x !== null).join(t.common.listSeparator);
}
