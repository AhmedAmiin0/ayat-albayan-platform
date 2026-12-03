import {
  ARABIC_SKILLS,
  attended,
  emptyContent,
  ISLAMIC_RATES,
  SEGMENT_KINDS,
  type ArabicSkill,
  type IslamicDomain,
  type IslamicRate,
  type QuickNote,
  type ReportContent,
  type ReportView,
  type SegmentKind,
  type TajweedTopic,
} from '@ab/shared';
import type { Attendance, Grade, Program } from '@ab/catalog';
import type { Locale } from '@ab/core';
import { fillSlots, rangeLabel, type RangeWords } from './v2-text';

/** What the lines read: a ReportView, or the live page's report (ReportPageReport). */
type LinesReport = Pick<
  ReportView,
  'attendance' | 'program' | 'content' | 'grade_overall' | 'homework' | 'next_plan' | 'notes'
>;

// A v2 report read by the admin (web and mobile): its lines in the form's order and words, so
// both apps show the same thing. Each app injects its `t` pieces (read per call).

/** The part of the app's `t.reports.v2` read here. */
export interface ReportV2Words extends RangeWords {
  attendanceTitle: string;
  attendance: Record<Attendance, string>;
  programTitle: string;
  segment: Record<SegmentKind, string>;
  tajweedTitle: string;
  tajweed: Record<TajweedTopic, string>;
  topic: string;
  skills: Record<ArabicSkill, string>;
  domainTitle: string;
  domains: Record<IslamicDomain, string>;
  memorized: string;
  islamicRates: Record<IslamicRate, string>;
  overall: string;
  homework: string;
  nextTitle: string;
  note: string;
  trackNote: string;
  quick: Record<QuickNote, string>;
}

export interface ReportV2Text {
  v2: ReportV2Words;
  grade: Record<Grade, string>;
  program: Record<Program, string>;
  lang: Locale;
}

/** One line: a label over its value. */
export interface ReportLine {
  key: string;
  label: string;
  value: string | null;
}

const gradeOf = (g: Grade | null, text: ReportV2Text) => (g ? text.grade[g] : null);

function quranLines(c: ReportContent, text: ReportV2Text): ReportLine[] {
  const { v2 } = text;
  const parts = c.segments.map((s, i) => {
    const range = rangeLabel(s, { words: v2, lang: text.lang });
    const grade = gradeOf(s.grade, text);
    return { key: `segment.${i}`, label: v2.segment[s.kind], value: grade ? `${range} · ${grade}` : range };
  });
  const notes = SEGMENT_KINDS.map((k) => ({
    key: `note.${k}`,
    label: fillSlots(v2.trackNote, { track: v2.segment[k] }),
    value: c.notes[k],
  }));
  const topic = c.tajweed ? v2.tajweed[c.tajweed] : null;
  const tajweed = { key: 'tajweed', label: v2.tajweedTitle, value: topic };
  return [...parts, ...notes, tajweed];
}

function arabicLines(c: ReportContent, text: ReportV2Text): ReportLine[] {
  const a = c.arabic;
  return [
    { key: 'topic', label: text.v2.topic, value: a?.topic ?? null },
    ...ARABIC_SKILLS.map((k) => ({ key: `skill.${k}`, label: text.v2.skills[k], value: gradeOf(a?.skills[k] ?? null, text) })),
  ];
}

const domainOf = (i: ReportContent['islamic'], v2: ReportV2Words) =>
  i?.domain ? v2.domains[i.domain] : null;

function islamicLines(c: ReportContent, text: ReportV2Text): ReportLine[] {
  const i = c.islamic;
  const { v2 } = text;
  return [
    { key: 'domain', label: v2.domainTitle, value: domainOf(i, v2) },
    { key: 'topic', label: v2.topic, value: i?.topic ?? null },
    { key: 'memorized', label: v2.memorized, value: i?.memorized ?? null },
    ...ISLAMIC_RATES.map((k) => ({ key: `rate.${k}`, label: v2.islamicRates[k], value: gradeOf(i?.rates[k] ?? null, text) })),
  ];
}

const CONTENT_LINES: Record<Program, (c: ReportContent, text: ReportV2Text) => ReportLine[]> = {
  quran: quranLines,
  arabic: arabicLines,
  islamic_studies: islamicLines,
};

/** Quick notes come before the teacher's words. */
function noteLine(r: LinesReport, text: ReportV2Text): ReportLine {
  const quick = (r.content?.quick ?? []).map((q) => text.v2.quick[q]);
  const parts = [...quick, ...(r.notes ? [r.notes] : [])];
  return { key: 'note', label: text.v2.note, value: parts.length > 0 ? parts.join('. ') : null };
}

const filled = (line: ReportLine) => line.value !== null && line.value !== '';

/**
 * The lines of a form_version 2 report, empty ones left out: attendance, then (attended or still
 * open) the program, its content per track, the overall grade, homework, next plan and note.
 * Absent / excused: the attendance and the note only, as the family receives it.
 */
export function reportV2Lines(r: LinesReport, text: ReportV2Text): ReportLine[] {
  const { v2 } = text;
  const attendance = {
    key: 'attendance',
    label: v2.attendanceTitle,
    value: r.attendance ? v2.attendance[r.attendance] : null,
  };
  if (r.attendance && !attended(r.attendance))
    return [attendance, noteLine(r, text)].filter(filled);
  const program = r.program ?? 'quran';
  const content: ReportContent = r.content ?? emptyContent();
  return [
    attendance,
    { key: 'program', label: v2.programTitle, value: text.program[program] },
    ...CONTENT_LINES[program](content, text),
    { key: 'overall', label: v2.overall, value: gradeOf(r.grade_overall, text) },
    { key: 'homework', label: v2.homework, value: r.homework },
    { key: 'nextPlan', label: v2.nextTitle, value: r.next_plan },
    noteLine(r, text),
  ].filter(filled);
}
