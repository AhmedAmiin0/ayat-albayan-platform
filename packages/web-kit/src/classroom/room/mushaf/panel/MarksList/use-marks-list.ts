import { useMarksSave, wordTextOf, type MarkedWord } from '@ab/client-core/mushaf';
import { surahName } from '@ab/shared';
import { wordParts, type MushafPage } from '@ab/shared/mushaf';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { roomWords } from '@ab/web-kit/classroom/room/mushaf/room/room-words';
import { locale } from '@ab/web-kit/lib/i18n/locale';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { MarkRow, MarksListProps } from './MarksList.types';

const M = t.mushaf.marks;

/** A word off the page on screen is named by its surah, the verse follows in the row label. */
function rowOf(mark: MarkedWord, page: MushafPage | undefined): MarkRow {
  const [surah, ayah] = wordParts(mark.word);
  const label = M.row.replace('{kind}', t.mushaf.kinds[mark.kind]);
  return {
    word: mark.word,
    kind: mark.kind,
    text: wordTextOf(page, mark.word) ?? surahName(surah, locale),
    label: label.replace('{ayah}', mushafNumber(ayah)),
  };
}

/**
 * The lesson's marks in mushaf order and, for the lesson teacher, the save to one report: the
 * only student's, or in a group lesson the student the teacher picks (marks are not per student).
 */
export function useMarksList({ room, page }: MarksListProps) {
  const save = useMarksSave(room);
  return {
    title: roomWords(room).marks.title.replace('{count}', mushafNumber(save.marks.length)),
    rows: save.marks.map((m) => rowOf(m, page)),
    empty: save.marks.length === 0,
    save,
  };
}
