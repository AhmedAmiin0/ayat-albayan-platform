import type { BandColor } from '@ab/shared';
import { useStore } from 'zustand';
import type { BookTool } from './book-pen';
import type { BookPen } from './book-pen';

/** The tool this viewer has picked. */
export function useBookTool(pen: BookPen): BookTool {
  return useStore(pen.state, (s) => s.tool);
}

/** The note ring whose field is open, if any. */
export function useBookNoteFor(pen: BookPen): string | null {
  return useStore(pen.state, (s) => s.noteFor);
}

/** The highlighter's colour. */
export function useBandColor(pen: BookPen): BandColor {
  return useStore(pen.state, (s) => s.color);
}
