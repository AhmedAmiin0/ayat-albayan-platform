import type { BandColor, WordLocator } from '@ab/shared';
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

/** A typed book: whether a tap on a word picks a letter first. */
export function useBookLetters(pen: BookPen): boolean {
  return useStore(pen.state, (s) => s.letters);
}

/** A typed book: the word whose letter choice is open, if any. */
export function useBookLetterFor(pen: BookPen): WordLocator | null {
  return useStore(pen.state, (s) => s.letterFor);
}
