import type { LessonStatus } from '@ab/catalog';
import type { ChangeSet, QueuedMessage } from '@/modules/teaching/scheduling/change-set';
import type { BookingPayload } from '@/modules/teaching/booking/core/booking.mapper';
import type { MessageDraft } from '@/modules/teaching/booking/core/booking.messages';

// Pure: no upcoming trial means a booking; else a move of that trial via apply_lesson_changes.

/** pick_trial_date's argument (migration 20261025000660). */
export type TrialPick = {
  actor: string;
  student_ids: string[];
  teacher_id: string;
  booking?: BookingPayload;
  change?: ChangeSet;
};

/** The upcoming trial a new date moves. */
export interface MovedTrial {
  id: string;
  rule_id: string | null;
  status: LessonStatus;
  starts_at: string;
  teacher_id: string;
  student_ids: string[];
}

interface PickInput {
  payload: BookingPayload;
  actorId: string;
}

const VIA = 'trial_new_date';

/** No upcoming trial: the booking itself, its audit row marked as a new trial date. */
export function bookPick({ payload, actorId }: PickInput): TrialPick {
  const audit = { after: { ...payload.audit.after, via: VIA } };
  return { actor: actorId, student_ids: payload.student_ids, teacher_id: payload.rule.teacher_id, booking: { ...payload, audit } };
}

/** The booking's confirmations for the new lesson (existing guardians only; the lead path never moves). */
function queued(drafts: readonly MessageDraft[], lessonId: string): QueuedMessage[] {
  return drafts.flatMap((m) =>
    m.guardian_id
      ? [{ ...m, guardian_id: m.guardian_id, lesson_id: lessonId, dedup_key: `booking_confirmation:${lessonId}:${m.guardian_id}` }]
      : [],
  );
}

type MoveInput = PickInput & { old: MovedTrial; lessonId: string; keepsYes: boolean };

/** The family said yes to this hour; who teaches it changes nothing for them. */
const isYesKept = ({ old, keepsYes }: MoveInput, startsAt: string): boolean =>
  keepsYes && old.status === 'confirmed' && Date.parse(old.starts_at) === Date.parse(startsAt);


/** The upcoming trial moves: `lessonId` (the request id) is the new row's id, so a replay finds it. */
export function movePick(input: MoveInput): TrialPick | null {
  const { payload, actorId, old, lessonId } = input;
  const [lesson] = payload.lessons;
  if (!lesson) return null;
  const teacherId = payload.rule.teacher_id;
  const kept = isYesKept(input, lesson.starts_at) ? { keep_confirmed: true as const } : {};
  const change: ChangeSet = {
    actor: actorId,
    changes: [{ id: old.id, from_status: old.status, to_status: 'rescheduled', chargeable: false }],
    lessons: [
      {
        ...{ id: lessonId, rule_id: old.rule_id, teacher_id: teacherId, ...lesson, ...kept },
        ...{ rescheduled_from_id: old.id, student_ids: old.student_ids },
      },
    ],
    messages: queued(payload.messages, lessonId),
    audit: {
      entity: 'lessons',
      entity_id: old.id,
      action: VIA,
      before: { status: old.status, starts_at: old.starts_at, teacher_id: old.teacher_id },
      after: { lesson_id: lessonId, starts_at: lesson.starts_at, teacher_id: teacherId, override_reason: lesson.override_reason },
    },
  };
  return { actor: actorId, student_ids: old.student_ids, teacher_id: teacherId, change };
}
