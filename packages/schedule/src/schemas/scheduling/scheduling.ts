import { z } from 'zod';
import { CANCEL_BY, DURATIONS, PACKAGE_SIZES } from '@ab/catalog';
import { STATUS_ROUTE_EVENTS } from '../../lessons/state-machine';
import { bookingExtras } from '../booking-extras';
import { clientRequestId, instant, localDate, requiredText, timeOfDay, timeZone } from '@ab/core';
import { dayTimesSchema } from '../day-times';

// Scheduling commands (docs/10-phase2-contracts.md). Command DTOs are camelCase; POST /booking's
// schema joins the people row schemas in @ab/shared. Times are never free text (rule 6):
// wall-clock "HH:MM" + IANA tz, local dates "YYYY-MM-DD", instants ISO-8601 with offset.

/** A one-lesson move's optional reason (docs/47 owner call 4), written on the moved-away row. */
export const moveReasonSchema = z.string().trim().min(1).max(500).optional();
export const lessonDuration = z.literal(DURATIONS);

/** 0 = Sunday ... 6 = Saturday, at least one, no repeats. */
export const bydaySchema = z
  .array(z.int().min(0).max(6))
  .min(1)
  .refine((days) => new Set(days).size === days.length, { message: 'duplicate_day' });

/** Admin books over a conflict only with a reason (R-SCH-04); stored in lessons.override_reason. */
export const overrideSchema = z.object({ reason: requiredText });

/** A weekly rule: teacher + days + local start time in tz + duration, from a local date. */
export const weeklyRuleSchema = z.object({
  teacherId: z.uuid(),
  byday: bydaySchema,
  startTimeLocal: timeOfDay,
  tz: timeZone,
  durationMin: lessonDuration,
  startsOn: localDate,
});

/** A booking's fields without the students; @ab/shared's bookingRequestSchema adds them (k5a). */
export const bookingBaseSchema = weeklyRuleSchema.extend({
  /** Absent only for a makeup (kind 'makeup'); refined below. */
  package: z.enum(PACKAGE_SIZES).optional(),
  ...bookingExtras,
  meetingLink: z.url().nullish(),
  override: overrideSchema.optional(),
  /** Idempotency key: a replay with the same id returns the first booking (rule 8). */
  clientRequestId: clientRequestId.optional(),
  /** The slot the admin picked; pins the first lesson when its wall time repeats (DST fall-back). */
  startsAt: instant.optional(),
  /** A package's weekdays with their own time (only those differing from startTimeLocal). */
  dayTimes: dayTimesSchema,
});

/** One occurrence, or this rule from that lesson on (R-SCH-07). */
export const rescheduleScopeSchema = z.enum(['one', 'rule']);

/**
 * Sent from the page of a leave: 409 `leave_decided` when the lesson no longer waits for an answer
 * in it, because somebody else answered or the days changed (docs/81 §5.3).
 */
const fromLeave = { timeOffId: z.uuid().optional() };
/** The start the sender saw: 409 `stale_time` when the lesson has another one by now. */
const seenAt = { expectedStartsAt: instant.optional() };

/** POST /lessons/:id/reschedule (R-SCH-07): one occurrence, or this rule from `startsOn` on. */
export const rescheduleRequestSchema = z.discriminatedUnion('scope', [
  z.object({
    scope: z.literal('one'),
    startsAt: instant,
    ...seenAt,
    ...fromLeave,
    /** docs/47 optional move reason; the teacher sees it in the student file. */
    reason: moveReasonSchema,
    /** Substitute teacher for this occurrence; defaults to the lesson's teacher. */
    teacherId: z.uuid().optional(),
    override: overrideSchema.optional(),
  }),
  z.object({
    scope: z.literal('rule'),
    newRule: weeklyRuleSchema,
    override: overrideSchema.optional(),
  }),
]);

/**
 * POST /lessons/:id/cancel (R-SCH-07). `rule` = this occurrence and every later one, never from the
 * page of a leave: that one answers for one lesson, at the hour it was seen.
 */
export const cancelRequestSchema = z
  .object({
    scope: rescheduleScopeSchema,
    by: z.enum(CANCEL_BY),
    reason: requiredText,
    ...seenAt,
    ...fromLeave,
  })
  .refine((body) => body.scope === 'one' || body.timeOffId === undefined, {
    path: ['timeOffId'],
    message: 'one_lesson_only',
  })
  .refine((body) => body.scope === 'one' || body.expectedStartsAt === undefined, {
    path: ['expectedStartsAt'],
    message: 'one_lesson_only',
  });

/** POST /teachers/me/lessons/:id/cancel (docs/46 D3): one lesson, a reason; by / scope forced. */
export const teacherCancelSchema = z.object({ reason: requiredText.max(500) });
export type TeacherCancelRequest = z.infer<typeof teacherCancelSchema>;

/** POST /schedule-rules/:id/cancel — ends the rule from `from` (default: today in rule.tz). */
export const ruleCancelRequestSchema = z.object({
  by: z.enum(CANCEL_BY),
  reason: requiredText,
  from: localDate.optional(),
});

/** POST /schedule-rules/:id/extend — weeks ahead from now (default settings.booking_horizon_weeks). */
export const ruleExtendRequestSchema = z.object({ weeks: z.int().min(1).max(12).optional() });

/**
 * POST /lessons/:id/status — attendance outcomes (R-SCH-08). `event` is the lesson's outcome;
 * `students` overrides it per student in a group or sibling lesson (R-STU-04).
 */
export const lessonStatusRequestSchema = z.object({
  event: z.enum(STATUS_ROUTE_EVENTS),
  students: z
    .array(z.object({ studentId: z.uuid(), event: z.enum(STATUS_ROUTE_EVENTS) }))
    .optional(),
});

/** The teacher's request for another time (R-SCH-08). */
export const lessonProposalRequestSchema = z.object({
  startsAt: instant,
  note: z.string().trim().max(500).optional(),
});
/** A reschedule, so a clash needs a reason; `startsAt` picks a time other than asked. */
export const proposalApproveSchema = z.object({
  override: overrideSchema.optional(),
  startsAt: instant.optional(),
});
/** POST /lesson-proposals/:id/reject — `note` reaches the family. */
export const proposalRejectSchema = z.object({ note: z.string().trim().max(500).optional() });

export type RescheduleScope = z.infer<typeof rescheduleScopeSchema>;
export type RescheduleRequest = z.infer<typeof rescheduleRequestSchema>;
export type CancelRequest = z.infer<typeof cancelRequestSchema>;
export type RuleCancelRequest = z.infer<typeof ruleCancelRequestSchema>;
export type RuleExtendRequest = z.infer<typeof ruleExtendRequestSchema>;
export type LessonStatusRequest = z.infer<typeof lessonStatusRequestSchema>;
export type WeeklyRule = z.infer<typeof weeklyRuleSchema>;
export type LessonProposalRequest = z.infer<typeof lessonProposalRequestSchema>;
export type ProposalApprove = z.infer<typeof proposalApproveSchema>;
export type ProposalReject = z.infer<typeof proposalRejectSchema>;
