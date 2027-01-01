import { useMushafPageNotes, type PageNote, type WordLabelWords } from '@ab/client-core/mushaf';
import { t } from '../../../../lib/i18n/i18n';
import { roomWords } from '../../look';
import type { PageNotesProps } from './PageNotes.types';

const present = (part: string | null): part is string => part !== null;

const noteText = (note: PageNote, names: WordLabelWords['pointer']): string =>
  [
    note.text,
    note.kind ? t.mushaf.kinds[note.kind] : null,
    note.pointer ? names[note.pointer] : null,
  ]
    .filter(present)
    .join(' · ');

/** The page's marks and pointers as one line a screen reader reads out when it changes. */
export function usePageNotes({ room, page }: PageNotesProps) {
  const notes = useMushafPageNotes(room.mushaf, page);
  const { pointer } = roomWords(room);
  const list = notes.map((note) => noteText(note, pointer)).join(t.mushaf.comma);
  return {
    line: notes.length === 0 ? t.mushaf.notes.empty : t.mushaf.notes.title.replace('{list}', list),
  };
}
