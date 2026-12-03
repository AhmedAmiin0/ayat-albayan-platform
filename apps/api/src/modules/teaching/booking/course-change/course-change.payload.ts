import type { Conflict, CourseChangeRequest } from '@ab/schedule';
import { randomUUID } from 'node:crypto';
import {
  confirmationMessages,
  type Contact,
  forMessages,
  planLessons,
} from '@/modules/teaching/lessons';
import type { NewLesson, NewRule } from '@/modules/teaching/scheduling';
import { addDays } from '@ab/time';
import type { Plan } from '@/modules/teaching/booking/plan/booking.plan';
import type { ChangePlan } from './course-change.plan';
import type { RouteOwner as ChangeRole } from '@ab/catalog';
import type { ChangeRule, OpenCourseLesson } from './course-change.repo';

// change_course's payload (migration 480): pure, so the whole write is unit-tested.

export interface PayloadInput {
  req: CourseChangeRequest & { clientRequestId: string; teacherId?: string };
  actor: { id: string; role: ChangeRole };
  subscriptionId: string;
  /** Active rules (the first leads): those reaching the change point end the day before it. */
  active: readonly ChangeRule[];
  moved: readonly (OpenCourseLesson & { rule_id: string | null })[];
  plan: ChangePlan;
  conflicts: readonly Conflict[];
  link: { teacherLink: string | null; auto: boolean };
  contacts: readonly Contact[];
  /** Lessons of the course before the change point that count (lessons_total − remaining). */
  counted: number;
}

const changesTeacher = (input: PayloadInput, head: ChangeRule): boolean =>
  input.req.teacherId !== undefined && input.req.teacherId !== head.teacher_id;

const newTeacher = (input: PayloadInput, head: ChangeRule) =>
  input.req.teacherId ?? head.teacher_id;

/** The override's reason, recorded only when the change books over a clash. */
const auditedReason = (input: PayloadInput) =>
  input.conflicts.length > 0 ? (input.req.override?.reason ?? null) : null;

/** One new rule per time with the teacher, link, package, lead and students; the first leads. */
function newRules(input: PayloadInput, head: ChangeRule): (NewRule & { lessons: NewLesson[] })[] {
  const studentIds = head.schedule_rule_students.map((s) => s.student_id);
  const overrides = head.schedule_rule_students.map(
    (s) => s.student?.meeting_link_override ?? null,
  );
  const clashes = new Set(input.conflicts.map((c) => c.startsAt));
  const firstId = randomUUID();
  // A new teacher brings their own room: the old rule's link was the previous teacher's.
  const meetingLink = changesTeacher(input, head) ? null : head.meeting_link;
  const overrideReason = input.req.override?.reason ?? null;
  return input.plan.plans.map((p: Plan, i) => {
    const rule: NewRule = {
      id: i === 0 ? firstId : randomUUID(),
      teacher_id: newTeacher(input, head),
      duration_min: p.timing.duration_min,
      start_time_local: p.timing.start_time_local,
      tz: p.timing.tz,
      byday: [...p.timing.byday],
      starts_on: p.timing.starts_on,
      ends_on: input.plan.endsOn,
      meeting_link: meetingLink,
      package: head.package,
      created_from_lead_id: head.created_from_lead_id,
      subscription_id: input.subscriptionId,
      first_rule_id: i === 0 ? null : firstId,
      student_ids: studentIds,
    };
    const lessons = planLessons({
      plan: { rule, occurrences: p.occurrences },
      link: { teacherLink: input.link.teacherLink, overrides },
      clashes,
      overrideReason,
    });
    return { ...rule, lessons };
  });
}

const moveOf = (m: PayloadInput['moved'][number]) => ({
  id: m.id,
  from_status: m.status,
  to_status: 'rescheduled',
  chargeable: false,
});

/** Active rules reaching the change point end at min(ends_on, startsOn − 1), never later. */
function endRules(input: PayloadInput) {
  const endsOld = addDays(input.req.startsOn, -1);
  return input.active
    .filter((r) => r.ends_on === null || r.ends_on >= input.req.startsOn)
    .map((r) => ({
      id: r.id,
      ends_on: r.ends_on !== null && r.ends_on < endsOld ? r.ends_on : endsOld,
      changes: input.moved.filter((m) => m.rule_id === r.id).map(moveOf),
    }));
}

/**
 * end_rules (each with its open lessons from the change point: rescheduled, not chargeable),
 * changes (every other moved lesson: `moved` is exactly what is written), new_rules with their
 * lessons, the first new lesson's confirmation and the audit row (actor's role, subscriptions).
 */
export function changePayload(input: PayloadInput): Record<string, unknown> {
  const [head] = input.active;
  if (!head) throw new Error('changePayload needs an active rule');
  const rules = newRules(input, head);
  const first = rules
    .flatMap((r) => r.lessons)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0];
  const ending = endRules(input);
  const ended = new Set(ending.map((r) => r.id));
  return {
    actor: input.actor.id,
    client_request_id: input.req.clientRequestId,
    subscription_id: input.subscriptionId,
    starts_on: input.req.startsOn,
    end_rules: ending,
    changes: input.moved.filter((m) => m.rule_id === null || !ended.has(m.rule_id)).map(moveOf),
    new_rules: rules,
    messages: first
      ? confirmationMessages(forMessages(first, input.link.auto), input.contacts)
      : [],
    audit: {
      entity: 'subscriptions',
      entity_id: input.subscriptionId,
      action: 'course_change',
      before: {
        rule_ids: input.active.map((r) => r.id),
        ended_rule_ids: [...ended],
        ends_on: head.ends_on,
      },
      after: {
        by: input.actor.role,
        teacher: { from: head.teacher_id, to: newTeacher(input, head) },
        new_rule_ids: rules.map((r) => r.id),
        starts_on: input.req.startsOn,
        ends_on: input.plan.endsOn,
        remaining: input.plan.remaining,
        counted: input.counted,
        moved: input.moved.map((m) => m.id),
        day_times: rules.map((r) => ({ byday: r.byday, start_time_local: r.start_time_local })),
        override_reason: auditedReason(input),
        conflicts: input.conflicts.map((c) => ({ ...c })),
      },
    },
  };
}
