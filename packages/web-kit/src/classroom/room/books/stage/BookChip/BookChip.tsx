import type { BookChipProps } from './BookChip.types';
import { ChipButton } from './ChipButton';

/** The open book's title chip above the shared page: the teacher's way back to the sheet. */
export function BookChip({ room }: BookChipProps) {
  if (!room.canShare || room.access === null) return null;
  return <ChipButton room={room} access={room.access} />;
}
