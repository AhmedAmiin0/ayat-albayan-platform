import { STUDENT_STATUSES, type StudentStatus } from '@ab/catalog';
import { z } from 'zod';
import { parseStatusList } from '../../schemas/student-filters';
import { NOT_SUBSCRIBED_STATUSES, PACKAGE_ENDED_STATUSES } from '../status-flow';

// A student list split by status with one rule for web, mobile and the API mappers. Every status
// sits in exactly one kind, so the kinds add up to «all» (docs/65 DATA-7).

/** Subscribed, not subscribed yet, package ended (renewal due), stopped, or every status. */
export const STUDENT_LIST_KINDS = ['active', 'trial', 'renewal', 'stopped', 'all'] as const;
export type StudentListKind = (typeof STUDENT_LIST_KINDS)[number];

/** The kinds of a list of current students only (a teacher's board), where none is stopped. */
export const CURRENT_LIST_KINDS = [
  'active',
  'trial',
  'renewal',
  'all',
] as const satisfies readonly StudentListKind[];

export type StudentKindCounts = Record<StudentListKind, number>;

/** Paused for now or stopped for good: off every teacher's current list. */
export const STOPPED_STATUSES = ['paused', 'churned'] as const satisfies readonly StudentStatus[];

const statusKindSchema = z.enum(['active', 'trial', 'renewal', 'stopped']);
type StatusKind = z.infer<typeof statusKindSchema>;

const KIND_STATUSES = z
  .record(statusKindSchema, z.array(z.enum(STUDENT_STATUSES)).readonly())
  .readonly()
  .decode({
    active: ['active'],
    trial: [...NOT_SUBSCRIBED_STATUSES],
    renewal: [...PACKAGE_ENDED_STATUSES],
    stopped: [...STOPPED_STATUSES],
  });

/** Current includes package-ended students, whose lessons run until renewal. */
export const CURRENT_STUDENT_STATUSES = [
  ...NOT_SUBSCRIBED_STATUSES,
  'active',
  ...PACKAGE_ENDED_STATUSES,
] as const satisfies readonly StudentStatus[];

/** true for a current student of the teacher (see CURRENT_STUDENT_STATUSES). */
export function isCurrentStudent(status: StudentStatus | null | undefined): boolean {
  return CURRENT_STUDENT_STATUSES.some((s) => s === status);
}

const isOfKind = (kind: StudentListKind, status: StudentStatus): boolean =>
  kind === 'all' || KIND_STATUSES[kind].includes(status);

export function countByKind(list: readonly { status: StudentStatus }[]): StudentKindCounts {
  const count = (kind: StudentListKind) => list.filter((s) => isOfKind(kind, s.status)).length;
  return {
    active: count('active'),
    trial: count('trial'),
    renewal: count('renewal'),
    stopped: count('stopped'),
    all: list.length,
  };
}

/** The students of one kind, in the list's order ('all' is the list as it is). */
export function splitByStatus<T extends { status: StudentStatus }>(
  list: readonly T[],
  kind: StudentListKind,
): T[] {
  return list.filter((s) => isOfKind(kind, s.status));
}

/** The statuses of one kind for the API filter. */
export function statusesOfKind(kind: StatusKind): StudentStatus[] {
  return [...KIND_STATUSES[kind]];
}

const sameSet = (list: readonly StudentStatus[], kind: StatusKind): boolean =>
  list.length === KIND_STATUSES[kind].length && list.every((s) => KIND_STATUSES[kind].includes(s));

/** Maps the `status` URL param to a segment; any other combination is null (none selected). */
export function kindOfStatusParam(status: string | undefined): StudentListKind | null {
  const list = parseStatusList(status) ?? [];
  if (list.length === 0) return 'all';
  return statusKindSchema.options.find((kind) => sameSet(list, kind)) ?? null;
}

/** The `status` URL param a segment writes ('all' writes none). */
export const statusParamOfKind = (kind: StudentListKind): string | undefined =>
  kind === 'all' ? undefined : statusesOfKind(kind).join(',');

const HTTP_URL = /^https?:\/\/[^\s/?#]+[^\s]*$/i;

/** An http(s) URL as it is, anything else (javascript:, a bare word, blank) null: safe to render as a link. */
export function safeHttpUrl(value: string | null | undefined): string | null {
  const text = value?.trim();
  return text && HTTP_URL.test(text) ? text : null;
}

/** GET /teachers and GET /sales/teachers: each teacher's current students by kind (server-side counts). */
export interface TeacherStudentCounts {
  active_count: number;
  trial_count: number;
}
