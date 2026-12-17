import { useMushafPageNotes, type PageNote } from '@ab/client-core/mushaf';
import { t } from '../../../../lib/i18n/i18n';
import type { PageNotesProps } from './PageNotes.types';

const present = (part: string | null): part is string => part !== null;

const noteText = (note: PageNote): string =>
  [
    note.text,
    note.kind ? t.mushaf.kinds[note.kind] : null,
    note.pointer ? t.mushaf.pointer[note.pointer] : null,
  ]
    .filter(present)
    .join(' · ');

/** The page's marks and pointers as one line a screen reader reads out when it changes. */
export function usePageNotes({ room, page }: PageNotesProps) {
  const notes = useMushafPageNotes(room.mushaf, page);
  const list = notes.map(noteText).join(t.mushaf.comma);
  return {
    line: notes.length === 0 ? t.mushaf.notes.empty : t.mushaf.notes.title.replace('{list}', list),
  };
}
