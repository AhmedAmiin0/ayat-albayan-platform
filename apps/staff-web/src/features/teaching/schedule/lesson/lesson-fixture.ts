import type { LessonTimeEditView, TimeEditMode } from '@ab/schedule';
import type { LessonStatus } from '@ab/catalog';
import { allowedLessonEvents, type LessonView } from '@ab/schedule';

// Test data only (imported by *.test.tsx): LessonView rows shaped like GET /lessons responses.

export const ABRAR = { id: 't-abrar', display_name_ar: 'أبرار', tz: 'Africa/Cairo' };
export const FATMA = { id: 't-fatma', display_name_ar: 'فاطمة الزهراء', tz: 'Africa/Cairo' };

export const SUHAILA = {
  id: 's-1',
  code: 'AB-0183',
  name: 'سهيلة',
  tz: 'Africa/Cairo',
  attendance: null,
  chargeable: true,
  seq: null,
};
export const JOUD = { ...SUHAILA, id: 's-2', code: 'AB-0184', name: 'جود', tz: 'Asia/Riyadh' };

export interface LessonOverrides {
  id?: string;
  starts_at?: string;
  minutes?: number;
  status?: LessonStatus;
  teacher?: LessonView['teacher'];
  students?: LessonView['students'];
  meeting_link?: string | null;
  rule_id?: string | null;
  conflicts?: LessonView['conflicts'];
  pending_proposal?: LessonView['pending_proposal'];
  trial?: boolean;
  /** The lesson's own teacher holds it in the platform classroom; left out = the fixed link. */
  platform_classroom?: boolean | undefined;
  /** R-SCH-11: what the admin may do to the time (the API sends it for admins only). */
  time_edit_mode?: TimeEditMode | null;
  time_edit?: LessonTimeEditView | null;
}

function editOf(o: LessonOverrides): Pick<LessonView, 'time_edit_mode' | 'time_edit'> {
  return {
    ...(o.time_edit_mode !== undefined && { time_edit_mode: o.time_edit_mode }),
    ...(o.time_edit !== undefined && { time_edit: o.time_edit }),
  };
}

const roomOf = (o: LessonOverrides): Pick<LessonView, 'platform_classroom'> =>
  o.platform_classroom === undefined ? {} : { platform_classroom: o.platform_classroom };

export function lesson(o: LessonOverrides = {}): LessonView {
  return {
    ...core(o),
    ...editOf(o),
    ...roomOf(o),
    conflicts: o.conflicts ?? [],
    pending_proposal: o.pending_proposal ?? null,
  };
}

type Core = Omit<LessonView, 'conflicts' | 'pending_proposal'>;

function timeOf(o: LessonOverrides): Pick<Core, 'starts_at' | 'ends_at'> {
  const startsAt = o.starts_at ?? '2026-10-04T14:00:00.000Z';
  const ends = Date.parse(startsAt) + (o.minutes ?? 45) * 60_000;
  return { starts_at: startsAt, ends_at: new Date(ends).toISOString() };
}

function whoOf(o: LessonOverrides): Pick<Core, 'id' | 'rule_id' | 'teacher' | 'students'> {
  return {
    id: o.id ?? 'l-1',
    rule_id: o.rule_id === undefined ? 'r-1' : o.rule_id,
    teacher: o.teacher ?? ABRAR,
    students: o.students ?? [SUHAILA],
  };
}

function core(o: LessonOverrides): Core {
  const status = o.status ?? 'scheduled';
  return {
    ...whoOf(o),
    ...timeOf(o),
    status,
    meeting_link: o.meeting_link === undefined ? 'https://meet.jit.si/ayat-abrar' : o.meeting_link,
    cancel_reason: null,
    override_reason: null,
    confirmed_at: null,
    rescheduled_from_id: null,
    allowed_events: allowedLessonEvents(status),
    trial: o.trial ?? false,
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** A stable uuid for a short test id; a uuid stays as it is, so a row is answered once. */
export const guidOf = (key: string): string => {
  if (UUID.test(key)) return key;
  const hash = Array.from(key).reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2 ** 48, 7);
  return `00000000-0000-4000-8000-${hash.toString(16).padStart(12, '0')}`;
};

/** The row as the API answers it: every id a uuid, since answers are parsed strictly. */
export function answered(l: LessonView): LessonView {
  const asked = l.pending_proposal;
  const proposal = asked && { ...asked, id: guidOf(asked.id) };
  return {
    ...l,
    id: guidOf(l.id),
    rule_id: l.rule_id && guidOf(l.rule_id),
    teacher: { ...l.teacher, id: guidOf(l.teacher.id) },
    students: l.students.map((s) => ({ ...s, id: guidOf(s.id) })),
    pending_proposal: proposal,
  };
}
