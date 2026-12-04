import {
  kindOfStatusParam,
  STUDENT_LIST_KINDS,
  statusesOfKind,
  type StudentListKind,
  type TeacherStudentCounts,
} from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { FilterPill } from '@ab/mobile-kit';
import { countOf, totalOf } from './student-filters';

// The same student-kind words on the sales teacher detail and the admin teacher file.

const L = t.studentLists;
const S = t.enums.studentStatus;

export const KIND_LABEL: Record<StudentListKind, string> = {
  active: L.active,
  trial: L.trial,
  renewal: S.pending_renewal,
  stopped: S.churned,
  all: L.all,
};

export const KIND_EMPTY: Record<StudentListKind, string> = {
  active: L.emptyActive,
  trial: L.emptyTrial,
  renewal: L.emptyAll,
  stopped: L.emptyAll,
  all: L.emptyAll,
};

/** The switch's pills, each with its count when the API gave one (never an invented number). */
export function kindPills(
  counts: Partial<Record<StudentListKind, number>>,
): FilterPill<StudentListKind>[] {
  return STUDENT_LIST_KINDS.map((kind) => {
    const count = counts[kind];
    return { value: kind, label: KIND_LABEL[kind], ...(count === undefined ? {} : { count }) };
  });
}

export function countsLine(c: TeacherStudentCounts): string {
  return L.counts
    .replace('{active}', String(c.active_count))
    .replace('{trial}', String(c.trial_count));
}

/** One kind's statuses summed; undefined until each is known. */
function kindCount(counts: unknown, kind: Exclude<StudentListKind, 'all'>): number | undefined {
  const parts = statusesOfKind(kind).map((s) => countOf(counts, s));
  return parts.every((n): n is number => n !== undefined)
    ? parts.reduce((a, b) => a + b, 0)
    : undefined;
}

/** Every status sits in one kind, so the kinds add up to «all» (docs/65 DATA-7). */
export function kindCounts(counts: unknown): Partial<Record<StudentListKind, number>> {
  return {
    active: kindCount(counts, 'active'),
    trial: kindCount(counts, 'trial'),
    renewal: kindCount(counts, 'renewal'),
    stopped: kindCount(counts, 'stopped'),
    all: totalOf(counts),
  };
}

/** Opens on the `status` param (a kind or a status list), else subscribed. */
export function presetKind(status: string | undefined): StudentListKind {
  const text = status?.trim() ?? '';
  if (text === '') return 'active';
  return STUDENT_LIST_KINDS.find((kind) => kind === text) ?? listedKind(text);
}

/** A status list opens on its kind; one that spans every kind, or none, opens on subscribed. */
function listedKind(text: string): StudentListKind {
  const listed = kindOfStatusParam(text);
  return listed === null || listed === 'all' ? 'active' : listed;
}
