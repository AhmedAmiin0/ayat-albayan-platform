import { surahName, type ReportWordMark } from '@ab/shared';
import { compareWordKeys, wordParts } from '@ab/shared/mushaf';
import { AR, esc, fill } from '@/modules/reporting/report-pdf/render/pdf-text';
import type { FamilyModel } from './family-model';

const r = AR.mushaf.report;
const INDIC = new Intl.NumberFormat('ar-EG', { useGrouping: false });

/** Older reports kept the key as the text when the page was not read; neither is a word. */
const wordTextOf = (mark: ReportWordMark): string | undefined =>
  mark.text === mark.word ? undefined : mark.text;

function markLine(mark: ReportWordMark): string {
  const [surah, ayah] = wordParts(mark.word);
  const text = wordTextOf(mark);
  const slots = { surah: surahName(surah), ayah: INDIC.format(ayah), kind: r.kinds[mark.kind] };
  const line = text === undefined ? fill(r.lineAyah, slots) : fill(r.line, { ...slots, text });
  return `<p class="muted">${esc(line)}</p>`;
}

/** docs/73: the shared Quran page's marks the teacher kept, in mushaf order. */
export function marksHtml(m: FamilyModel): string {
  const marks = [...(m.content.wordMarks ?? [])].sort((x, y) => compareWordKeys(x.word, y.word));
  return marks.length > 0
    ? `<section><h2>${esc(r.title)}</h2>${marks.map(markLine).join('')}</section>`
    : '';
}
