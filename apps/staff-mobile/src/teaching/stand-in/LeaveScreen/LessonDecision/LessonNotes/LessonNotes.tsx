import { Button, Note, t } from '@ab/mobile-kit';
import type { LessonNotesProps } from './LessonNotes.types';

/** What to know before choosing, and the way to a request that has to be answered first. */
export function LessonNotes({ notes, onAnswer }: LessonNotesProps) {
  return (
    <>
      {notes.map((note) => (
        <Note key={note}>{note}</Note>
      ))}
      {onAnswer === null ? null : (
        <Button variant="secondary" label={t.hr.phone.lessons.answerAsked} onPress={onAnswer} />
      )}
    </>
  );
}
