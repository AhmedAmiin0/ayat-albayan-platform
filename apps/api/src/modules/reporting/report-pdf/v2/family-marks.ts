import { compareWordKeys, surahName, wordParts, type ReportWordMark } from '@ab/shared';
import { AR, esc, fill } from '@/modules/reporting/report-pdf/render/pdf-text';
import type { FamilyModel } from './family-model';

const r = AR.mushaf.report;
const INDIC = new Intl.NumberFormat('ar-EG', { useGrouping: false });

function markLine(mark: ReportWordMark): string {
  const [surah, ayah] = wordParts(mark.word);
  const text = fill(r.line, {
    surah: surahName(surah),
    ayah: INDIC.format(ayah),
    text: mark.text,
    kind: r.kinds[mark.kind],
  });
  return `<p class="muted">${esc(text)}</p>`;
}

/** docs/73: the shared Quran page's marks the teacher kept, in mushaf order. */
export function marksHtml(m: FamilyModel): string {
  const marks = [...(m.content.wordMarks ?? [])].sort((x, y) => compareWordKeys(x.word, y.word));
  return marks.length > 0
    ? `<section><h2>${esc(r.title)}</h2>${marks.map(markLine).join('')}</section>`
    : '';
}
