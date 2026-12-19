import { BOOK_NOTE_MAX } from '@ab/shared';
import { useId, useState, type SubmitEvent } from 'react';
import type { BookNoteFieldProps } from './BookNoteField.types';

/** The note ring's one line, kept with the ring for the report (never sent to the room). */
export function useBookNoteField({ room, pen, id }: BookNoteFieldProps) {
  const [text, setText] = useState(() => room.store.state.getState().notes[id] ?? '');
  return {
    inputId: useId(),
    hintId: useId(),
    max: BOOK_NOTE_MAX,
    text,
    setText,
    save: (e: SubmitEvent) => {
      e.preventDefault();
      room.store.setNote(id, text);
      pen.closeNote();
    },
  };
}
