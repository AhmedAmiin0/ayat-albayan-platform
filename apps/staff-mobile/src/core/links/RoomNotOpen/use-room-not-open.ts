import { useAnnounce } from '@ab/mobile-kit';
import type { RoomNotOpenProps } from './RoomNotOpen.types';

/** Reads the words aloud on iOS, whose live regions stay silent when they appear. */
export function useRoomNotOpen({ text, hint }: Pick<RoomNotOpenProps, 'text' | 'hint'>): void {
  useAnnounce([text, hint].filter(Boolean).join(' '));
}
