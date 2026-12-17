import { useStore } from 'zustand';
import type { BookTool } from './book-pen.schemas';
import type { BookPen } from './book-pen.types';

/** The tool this viewer has picked. */
export function useBookTool(pen: BookPen): BookTool {
  return useStore(pen.state, (s) => s.tool);
}

/** The note ring whose field is open, if any. */
export function useBookNoteFor(pen: BookPen): string | null {
  return useStore(pen.state, (s) => s.noteFor);
}
