import type { Rubric } from '@ab/shared';
import type { Attendance, Grade, Program } from '@ab/catalog';

/** Everything the report PDF shows (R-REP-03, docs/07 §13): read from the DB, never typed. */
export interface ReportPdfModel {
  student: { name: string; code: string };
  teacherName: string;
  program: Program;
  startsAt: Date;
  endsAt: Date;
  /** The guardian's zone: the PDF is theirs, like the report_ready message. */
  tz: string;
  /** R-LES-03: v_lesson_sequence.seq, else completed before plus one. */
  lessonNo: number;
  /**
   * This lesson's place in the package it consumed, null when it consumed none (trial, excused).
   */
  slot: PackageSlot | null;
  attendance: Attendance;
  recited: string | null;
  newMemorization: string | null;
  revision: string | null;
  theory: string | null;
  grades: Record<Rubric, Grade | null>;
  overall: Grade | null;
  notes: string | null;
  homework: string | null;
  nextPlan: string | null;
  generatedAt: Date;
  /** The footer's contact line (settings.academy_contact); absent = the built-in CONTACT. */
  contact?: PdfContact;
}

/** Already display-ready: the site as typed, the WhatsApp number grouped («+966 56 610 1447»). */
export interface PdfContact {
  site?: string;
  whatsapp?: string;
}

export interface PackageSlot {
  /** 1-based; above `total` when the student attended past the package (FIFO overflow). */
  position: number;
  total: number;
}

export interface SlotPackage {
  id: string;
  lessonsTotal: number;
  /**
   * Taken before the platform (migration 932): the package holds lessonsTotal − this platform
   * lessons.
   */
  lessonsUsedBefore?: number;
  /** A stopped package (migration 991): it holds lessonsUsedAtStop − lessonsUsedBefore, no more. */
  lessonsUsedAtStop?: number | null;
  /** Local date YYYY-MM-DD. */
  startsOn: string;
  /** ISO instant. */
  createdAt: string;
}

/** R-LES-03, printed without a package slot: v_lesson_sequence.seq, else completed + 1. */
export const sequenceNo = (s: { seq: number | null; completedBefore: number }): number =>
  s.seq ?? s.completedBefore + 1;

const byStart = (a: SlotPackage, b: SlotPackage) =>
  a.startsOn.localeCompare(b.startsOn) ||
  Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
  a.id.localeCompare(b.id);

const isLessonNumber = (n: number | null): n is number => n !== null && n >= 1;
const usedBefore = (p: SlotPackage): number => p.lessonsUsedBefore ?? 0;
/** The units this package gives the platform: up to its stop, less those used before it. */
const capOf = (p: SlotPackage): number => (p.lessonsUsedAtStop ?? p.lessonsTotal) - usedBefore(p);

/**
 * Which package unit lesson `n` used (n = v_package_lessons.n, the student's nth consuming
 * lesson): packages fill FIFO in (starts_on, created_at, id) order and overflow lands on the
 * newest, exactly as migration 123 allocates them (932: after its lessons used before the
 * platform). Stable: later lessons never change it.
 */
export function packageSlot(
  n: number | null,
  packages: readonly SlotPackage[],
): PackageSlot | null {
  if (!isLessonNumber(n)) return null;
  const sorted = [...packages].sort(byStart);
  let capFrom = 0;
  for (const [i, p] of sorted.entries()) {
    const cap = capOf(p);
    if (n <= capFrom + cap || i === sorted.length - 1) {
      return { position: n - capFrom + usedBefore(p), total: p.lessonsTotal };
    }
    capFrom += cap;
  }
  return null;
}
