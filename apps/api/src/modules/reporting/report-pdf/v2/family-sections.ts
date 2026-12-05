import { JUZ_NAMES, SEGMENT_KINDS, surahName } from '@ab/shared';
import type { Grade, Program } from '@ab/catalog';
import { AR, esc, fill, para } from '@/modules/reporting/report-pdf/render/pdf-text';
import type { FamilyModel } from './family-model';

const v = AR.reports.v2;
const f = v.family;

const gradePill = (g: Grade | null) =>
  g === null ? '' : `<span class="pill">${esc(AR.enums.grade[g])}</span>`;

function row(title: string, input: { value?: string; grade: Grade | null }): string {
  const value = input.value ? `<span class="v">${input.value}</span>` : '';
  return `<div class="row"><div class="what"><span class="k">${esc(title)}</span>${value}</div>${gradePill(input.grade)}</div>`;
}

const line = (text: string) => `<p class="muted">${text}</p>`;

type Grades = Partial<Record<string, Grade | null>>;

const gradedRows = (titles: Record<string, string>, grades: Grades) =>
  Object.entries(titles)
    .filter(([k]) => grades[k])
    .map(([k, title]) => row(title, { grade: grades[k] ?? null }));

function quranParts({ content }: FamilyModel): string[] {
  const rows = content.segments.map((s) =>
    row(v.segment[s.kind], {
      value: esc(fill(v.rangeShort, { surah: surahName(s.surah), from: s.from, to: s.to })),
      grade: s.grade,
    }),
  );
  const juz = content.juzParts.map((p) =>
    row(v.segment[p.kind], {
      value: esc(fill(v.juzValue, { juz: p.juz, name: JUZ_NAMES[p.juz - 1] ?? '' })),
      grade: p.grade,
    }),
  );
  const notes = SEGMENT_KINDS.flatMap((k) => {
    const note = content.notes[k];
    return note ? [line(esc(`${v.segment[k]}: ${note}`))] : [];
  });
  const theory = content.tajweed
    ? [line(esc(fill(f.theoryLine, { topic: v.tajweed[content.tajweed] })))]
    : [];
  return [...rows, ...juz, ...notes, ...theory];
}

function arabicParts({ content }: FamilyModel): string[] {
  const a = content.arabic;
  const topic = a?.topic
    ? [line(esc(fill(f.domainLine, { domain: v.topic, topic: a.topic })))]
    : [];
  return [...topic, ...gradedRows(v.skills, a?.skills ?? {})];
}

const subject = (i: NonNullable<FamilyModel['content']['islamic']>): string[] => {
  const area = i.domain ? v.domains[i.domain] : null;
  if (area && i.topic) return [fill(f.domainLine, { domain: area, topic: i.topic })];
  if (i.topic) return [fill(f.domainLine, { domain: v.topic, topic: i.topic })];
  return area ? [area] : [];
};

function islamicParts({ content }: FamilyModel): string[] {
  const i = content.islamic;
  if (!i) return [];
  const memorized = i.memorized ? [fill(f.memorizedLine, { text: i.memorized })] : [];
  const texts = [...subject(i), ...memorized].map((text) => line(esc(text)));
  return [...texts, ...gradedRows(v.islamicRates, i.rates)];
}

const PARTS: Record<Program, (m: FamilyModel) => string[]> = {
  quran: quranParts,
  arabic: arabicParts,
  islamic_studies: islamicParts,
};

export function doneHtml(m: FamilyModel): string {
  const parts = PARTS[m.program](m);
  const done =
    parts.length > 0 ? `<section><h2>${esc(f.doneToday)}</h2>${parts.join('')}</section>` : '';
  const overall = m.overall
    ? `<section class="overall"><span class="k">${esc(v.overall)}</span><span class="w">${esc(AR.enums.grade[m.overall])}</span></section>`
    : '';
  return done + overall;
}

/** Pages held in the juz of today's new memorization (Quran, v2 history only). */
export function progressHtml(m: FamilyModel): string {
  const p = m.progress;
  if (!p) return '';
  const juzName = JUZ_NAMES[p.juz - 1] ?? '';
  const pct = Math.round((p.done / p.total) * 100);
  const vars = { juz: p.juz, done: p.done, total: p.total };
  const completed = p.completed.map((j) =>
    fill(f.juzName, { name: JUZ_NAMES[j - 1] ?? String(j) }),
  );
  return [
    `<section><h2>${esc(f.progress)}</h2>`,
    `<div class="bar-head"><span>${esc(fill(f.juzLabel, { juz: p.juz, name: juzName }))}</span><span>${esc(fill(f.pagesOf, vars))}</span></div>`,
    `<div class="bar" role="img" aria-label="${esc(fill(f.progressAria, vars))}"><i style="width:${pct}%"></i></div>`,
    completed.length > 0 ? line(esc(fill(f.completedJuz, { list: completed.join('، ') }))) : '',
    '</section>',
  ].join('');
}

export function homeworkHtml(m: FamilyModel): string {
  return m.homework
    ? `<section><h2>${esc(v.homework)}</h2><p class="text">${para(m.homework)}</p></section>`
    : '';
}

export function noteHtml(m: FamilyModel): string {
  const quick = m.content.quick.map((q) => v.quick[q]);
  const text = [quick.join('، '), m.notes?.trim() ?? ''].filter(Boolean).join('. ');
  return text
    ? `<section class="note"><h2>${esc(f.teacherNote)}</h2><p class="text">${para(text)}</p></section>`
    : '';
}
