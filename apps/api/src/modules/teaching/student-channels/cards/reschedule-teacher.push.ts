import { joinNames, lessonWhenText } from '@ab/shared';
import { ar } from '@/common/infra/i18n/server-text';
import type { PushTarget } from '@/common/push/push.service';
import type { RescheduleRequest } from './reschedule-cards.types';

/**
 * The lesson's teacher hears of a new family request by bell and push whatever her chat mode
 * (docs/72 Part 7 item 2): in WhatsApp mode she never opens the app chat that holds the card.
 * It rides the lesson_rescheduled kind (the teacher's schedule bell: from, to) under its own
 * title; the subject is the event id, so a repeated delivery writes no second row.
 */
export function teacherRequestPush(r: RescheduleRequest, eventId: string): PushTarget {
  const when = (at: string) => lessonWhenText(new Date(at), r.teacher.tz);
  return {
    kind: 'lesson_rescheduled',
    subject: `reschedule_request:${eventId}`,
    title: ar.teacherBoard.push.familyRequest,
    vars: {
      student: joinNames(r.studentNames),
      from: when(r.lessonStartsAt),
      when: when(r.proposedStartsAt),
    },
    data: { lessonId: r.lessonId },
    profileIds: r.teacher.profileId === null ? [] : [r.teacher.profileId],
  };
}
