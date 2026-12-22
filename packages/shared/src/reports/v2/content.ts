import { z } from 'zod';
import { GRADES } from '@ab/catalog';
import { isAyah, JUZ_COUNT, SURAH_COUNT } from '../quran/quran';
import { REPORT_PAGE_LINES_MAX, reportPageLine, reportVerseMark } from './page-lines.schemas';
import { REPORT_MARKS_MAX, reportWordMark } from './word-marks.schemas';

// The v2 lesson report's structured content (docs/design/report-form): stored
// whole in lesson_reports.content (jsonb, form_version 2, migration 20261028000940).

/** The three Quran tracks, in the form's order: recitation, new memorization, revision. */
export const SEGMENT_KINDS = ['recited', 'new', 'revision'] as const;
export type SegmentKind = (typeof SEGMENT_KINDS)[number];

/** Tajweed lesson topic chips (optional, one). */
export const TAJWEED_TOPICS = ['noon_sakin', 'meem_sakin', 'madd', 'qalqala', 'makharij'] as const;
export type TajweedTopic = (typeof TAJWEED_TOPICS)[number];

/** Arabic program: the four graded skills. */
export const ARABIC_SKILLS = ['reading', 'writing', 'listening', 'grammar'] as const;
export type ArabicSkill = (typeof ARABIC_SKILLS)[number];

/** Islamic studies domain chips and the two graded rows. */
export const ISLAMIC_DOMAINS = ['aqeedah', 'fiqh', 'seerah', 'hadith', 'adab'] as const;
export type IslamicDomain = (typeof ISLAMIC_DOMAINS)[number];
export const ISLAMIC_RATES = ['comprehension', 'participation'] as const;
export type IslamicRate = (typeof ISLAMIC_RATES)[number];

export const QUICK_NOTES = ['keep_going', 'daily_revision', 'tajweed_focus'] as const;
export type QuickNote = (typeof QUICK_NOTES)[number];

/**
 * A form holds and sends at most this many surah parts: apps already on phones read reports with
 * their own copy of this schema, capped at 9, so the send cap rises only after they update.
 */
export const MAX_SEGMENTS = 9;
/** What a saved report may hold when read: above the send cap, so raising it breaks no reader. */
export const MAX_SEGMENTS_READ = 40;

/** A form sends at most this many whole-juz parts, over its three tracks. */
export const MAX_JUZ_PARTS = JUZ_COUNT;
/** What a saved report may hold when read: every juz on every track. */
export const MAX_JUZ_PARTS_READ = JUZ_COUNT * SEGMENT_KINDS.length;

const grade = z.enum(GRADES).nullable().default(null);
const shortText = z
  .string()
  .trim()
  .max(300)
  .transform((v) => (v === '' ? null : v))
  .nullable()
  .default(null);
/** The longest note a Quran track takes. */
export const TRACK_NOTE_MAX = 1000;
const trackNote = z
  .string()
  .trim()
  .max(TRACK_NOTE_MAX)
  .transform((v) => (v === '' ? null : v))
  .nullable()
  .default(null);
const ayah = z.int().min(1).max(286);

/** One surah part: the surah, the ayah range (from ≤ to, both in the surah) and its grade. */
export const segmentSchema = z
  .object({
    kind: z.enum(SEGMENT_KINDS),
    surah: z.int().min(1).max(SURAH_COUNT),
    from: ayah,
    to: ayah,
    grade,
  })
  .refine((s) => s.from <= s.to && isAyah({ surah: s.surah, ayah: s.to }), {
    message: 'invalid_range',
    path: ['to'],
  });

/** One whole juz of a track and its grade (the surah parts' sibling, for a juz done in one go). */
export const juzPartSchema = z.object({
  kind: z.enum(SEGMENT_KINDS),
  juz: z.int().min(1).max(JUZ_COUNT),
  grade,
});

const gradesOf = <K extends string>(keys: readonly K[]) =>
  z.object(Object.fromEntries(keys.map((k) => [k, grade])) as Record<K, typeof grade>);

export const arabicContentSchema = z.object({
  topic: shortText,
  skills: gradesOf(ARABIC_SKILLS).prefault({}),
});

export const islamicContentSchema = z.object({
  domain: z.enum(ISLAMIC_DOMAINS).nullable().default(null),
  topic: shortText,
  memorized: shortText,
  rates: gradesOf(ISLAMIC_RATES).prefault({}),
});

/** One free-text line per Quran track (optional); contents saved before it existed lack it. */
export const trackNotesSchema = z.object({
  recited: trackNote,
  new: trackNote,
  revision: trackNote,
});

/** lesson_reports.content for form_version 2. Every part has a default, so `{}` is an empty form. */
export const reportContentSchema = z.object({
  segments: z
    .array(segmentSchema)
    .max(MAX_SEGMENTS_READ, { message: 'too_many_segments' })
    .default([]),
  juzParts: z
    .array(juzPartSchema)
    .max(MAX_JUZ_PARTS_READ, { message: 'too_many_juz' })
    .default([]),
  tajweed: z.enum(TAJWEED_TOPICS).nullable().default(null),
  arabic: arabicContentSchema.nullable().default(null),
  islamic: islamicContentSchema.nullable().default(null),
  quick: z.array(z.enum(QUICK_NOTES)).max(QUICK_NOTES.length).default([]),
  notes: trackNotesSchema.prefault({}),
  /** The shared Quran page's marks the teacher kept (docs/73); absent before any were added. */
  wordMarks: z.array(reportWordMark).max(REPORT_MARKS_MAX).optional(),
  /** The lesson book pages' marks the teacher kept (docs/74), one line per book page. */
  pageLines: z.array(reportPageLine).max(REPORT_PAGE_LINES_MAX).optional(),
  /** Typed book words the teacher kept (docs/74 Phase 2); older apps ignore this key. */
  verseMarks: z.array(reportVerseMark).max(REPORT_PAGE_LINES_MAX).optional(),
});

export type ReportSegment = z.output<typeof segmentSchema>;
export type ReportJuzPart = z.output<typeof juzPartSchema>;
export type TrackNotes = z.output<typeof trackNotesSchema>;
export type ArabicContent = z.output<typeof arabicContentSchema>;
export type IslamicContent = z.output<typeof islamicContentSchema>;
export type ReportContent = z.output<typeof reportContentSchema>;
/** What a client sends: every part optional. */
export type ReportContentInput = z.input<typeof reportContentSchema>;

/** An empty v2 form. */
export const emptyContent = (): ReportContent => reportContentSchema.parse({});
