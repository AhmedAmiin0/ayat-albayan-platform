import { useMarksSave } from '@ab/client-core/mushaf';
import { mushafNumber, roomWords } from '../../look';
import { rowOf, saveView } from './marks-list.helpers';
import type { MarksListProps } from './MarksList.types';

/** The lesson's marks with their words, and the teacher's save to one report. */
export function useMarksList({ room, page }: MarksListProps) {
  const save = useMarksSave(room);
  return {
    title: roomWords(room).marks.title.replace('{count}', mushafNumber(save.marks.length)),
    rows: save.marks.map((m) => rowOf(m, page)),
    ...saveView(save),
  };
}
