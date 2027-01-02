import { everybodyLines, wayOff } from '@ab/client-core';
import { t, useNow, usePermissions } from '@ab/web-kit';
import type { EverybodyNoteProps } from './EverybodyNote.types';

export function useEverybodyNote({ kind, students, placed }: EverybodyNoteProps): string[] {
  const now = useNow();
  const canBook = usePermissions().can('booking.write');
  const words = { ...t.lessons.everybody, separator: t.common.listSeparator };
  return everybodyLines(words, { kind, students, way: wayOff(placed, { now, canBook }) });
}
