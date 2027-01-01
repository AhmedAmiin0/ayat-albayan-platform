import { ALL_PUSH_KINDS, type AnyPushKind, type UserRole } from '@ab/catalog';

// What a bell row may be about, by who reads it (docs/50 §2, §4): a child student never sees
// money, and a teacher never a family's. PushAudience applies it at send time, after the kind's
// permissions (PUSH_KIND_PERMISSIONS).

/**
 * The office; a teacher; a family (a guardian, or an adult student who is their own contact); a
 * child student.
 */
export type PushReader = 'staff' | 'teacher' | 'family' | 'child';

/** A lesson, its report or the student's meeting: what every family reader may hear about. */
const LESSON_PUSH_KINDS = [
  'lesson_starting',
  'lesson_live',
  'report_sent',
  'lesson_request_declined',
  'lesson_rescheduled',
  'lesson_cancelled',
  'course_paused',
  'course_resumed',
  'lesson_attend_ask',
  'lesson_attend_ring',
  'lesson_call',
  'lesson_call_missed',
  'meeting_live',
] as const satisfies readonly AnyPushKind[];

/** Money news: for the guardian or an adult student, never a child. */
const MONEY_PUSH_KINDS = [
  'payment_due',
  'payment_received',
] as const satisfies readonly AnyPushKind[];

/** What names a family's money: a commission is a share of what one family paid. */
const FAMILY_MONEY_KINDS: readonly AnyPushKind[] = [...MONEY_PUSH_KINDS, 'commission_earned'];

/** The student's chat with the teacher: every family reader, a child too. */
const CHAT_PUSH_KINDS = ['channel_message'] as const satisfies readonly AnyPushKind[];

/** The family app's update notice: whoever holds the app, a child too. */
const APP_PUSH_KINDS = ['family_app_update'] as const satisfies readonly AnyPushKind[];

/** Everything a child hears; a family hears its money news as well. */
const CHILD_PUSH_KINDS = [...LESSON_PUSH_KINDS, ...CHAT_PUSH_KINDS, ...APP_PUSH_KINDS];

const among =
  (kinds: readonly AnyPushKind[]) =>
  (kind: AnyPushKind): boolean =>
    kinds.includes(kind);

const READS: Readonly<Record<PushReader, (kind: AnyPushKind) => boolean>> = {
  staff: () => true,
  teacher: (kind) => !FAMILY_MONEY_KINDS.includes(kind),
  family: among([...CHILD_PUSH_KINDS, ...MONEY_PUSH_KINDS]),
  child: among(CHILD_PUSH_KINDS),
};

/** A student login reads as family only when it is its own contact (students.contact_is_self). */
const READER_OF: Readonly<Record<UserRole, (contactIsSelf: boolean) => PushReader>> = {
  admin: () => 'staff',
  teacher: () => 'teacher',
  assistant: () => 'staff',
  sales: () => 'staff',
  guardian: () => 'family',
  student: (self) => (self ? 'family' : 'child'),
};

/** The reader a profile is; no role (or no student row) reads as a child: the strictest. */
export function pushReaderOf(role: UserRole | null, contactIsSelf: boolean): PushReader {
  return role ? READER_OF[role](contactIsSelf) : 'child';
}

/** May this reader be told about `kind`? Staff: whatever their permissions allow. */
export const readerMayGet = (reader: PushReader, kind: AnyPushKind): boolean => READS[reader](kind);

/** The roles whose old rows are read again: the login may have been an assistant's when written. */
const REREAD: ReadonlyMap<UserRole | null, PushReader> = new Map([['teacher', 'teacher']]);

/** The kinds a role's bell list and its unread count leave out, however old the row. */
export function hiddenPushKinds(role: UserRole | null): readonly AnyPushKind[] {
  const reader = REREAD.get(role);
  return reader ? ALL_PUSH_KINDS.filter((kind) => !readerMayGet(reader, kind)) : [];
}
