import { threadBadge, type ThreadDetail, type ThreadView } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { InboxMode } from '@/features/messaging/inbox/shared/mode';
import type {
  ComposerContext,
  LeadName,
  TemplateState,
  ThreadChatInput,
  ThreadChatView,
} from './ThreadPane.types';

type People = ThreadDetail['people'];

export const firstPage = (data: { pages: ThreadDetail[] } | undefined) => data?.pages[0];

export const threadOf = (first: ThreadDetail | undefined) => first?.thread ?? null;

export const leadStudent = (lead: LeadName | null | undefined) =>
  lead?.qualification.student_name ?? null;

/** /leads is the admin's: never asked in teacher mode (the API also nulls lead_id there). */
export const isLeadThread = (mode: InboxMode, th: ThreadView | null): boolean =>
  mode === 'admin' && !!th?.lead_id && !th.guardian_id && !th.teacher_id;

export const waitingKeys = (templates: readonly TemplateState[] | undefined): Set<string> =>
  new Set((templates ?? []).filter((x) => x.status !== 'approved').map((x) => x.key));

export function composerContext(input: ThreadChatInput, th: ThreadView): ComposerContext {
  const first = input.first;
  return {
    studentName: input.studentName,
    firstStudentName: first?.people.students[0]?.name ?? null,
    teacherName: th.teacher_name,
    lessons: first?.lessons ?? [],
  };
}

/** Sales keeps the children for its header line; their packages arrive null, so no badge. */
export const chatPeople = (mode: InboxMode, first: ThreadDetail | undefined): People | null =>
  mode === 'teacher' ? null : (first?.people ?? null);

export const familyOf = (mode: InboxMode, people: People | null): People | null =>
  mode === 'admin' && people?.guardian ? people : null;

/** Until /teachers/me answers, a teacher's number counts as their own (no composer). */
export const isOwnThread = (mode: InboxMode, th: ThreadView, meId: string | undefined) =>
  mode === 'teacher' && !!th.teacher_id && (meId === undefined || meId === th.teacher_id);

export function readOnlyText(own: boolean, send: boolean): string | null {
  if (own) return t.inbox.ownThreadReadOnly;
  return send ? null : t.inbox.sendNotAllowed;
}

export const headerBadge = (mode: InboxMode, people: People | null) =>
  mode === 'admin' && people ? threadBadge(people) : null;

export function threadChatView(input: ThreadChatInput, th: ThreadView): ThreadChatView {
  const people = chatPeople(input.mode, input.first);
  const family = familyOf(input.mode, people);
  const isLead = isLeadThread(input.mode, th);
  const panel = isLead || !!family;
  const readOnly = readOnlyText(isOwnThread(input.mode, th, input.meId), input.send);
  const { listSearch, headingId } = input;
  const badge = headerBadge(input.mode, people);
  const lists = input.first?.lists;
  return {
    ...input,
    thread: th,
    waiting: waitingKeys(input.templates),
    context: composerContext(input, th),
    people,
    family,
    isLead,
    panel,
    sheetOpen: input.sheet && panel,
    readOnly,
    actionsOn: !readOnly && input.mode !== 'teacher',
    header: { thread: th, listSearch, headingId, badge, lists, callable: !readOnly },
  };
}
