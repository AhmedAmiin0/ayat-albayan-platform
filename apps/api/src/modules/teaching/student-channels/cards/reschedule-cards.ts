import type { ChannelCard } from '@ab/shared';
import { ar } from '@/common/infra/i18n/server-text';
import type { CardPost } from './channel-cards.types';
import type { RequestTimes } from './reschedule-cards.types';

/** The teacher's chat card with the accept and decline buttons (docs/72 Part 7 item 2). */
export function requestCardPost(r: RequestTimes): CardPost {
  const card: ChannelCard = {
    type: 'reschedule_request',
    request_id: r.id,
    lesson_id: r.lessonId,
    proposed_starts_at: new Date(r.proposedStartsAt).toISOString(),
  };
  return { lessonId: r.lessonId, card, body: ar.studentChannel.rescheduleCards.request };
}

/** The new start once accepted (the asked one until the move is linked), else the kept one. */
const answeredStart = (r: RequestTimes, accepted: boolean): string =>
  accepted ? (r.movedStartsAt ?? r.proposedStartsAt) : r.lessonStartsAt;

/** The answer card back to the student. */
export function answerCardPost(r: RequestTimes, accepted: boolean): CardPost {
  const card: ChannelCard = {
    type: 'reschedule_answer',
    request_id: r.id,
    lesson_id: r.lessonId,
    accepted,
    starts_at: new Date(answeredStart(r, accepted)).toISOString(),
  };
  const text = ar.studentChannel.rescheduleCards;
  return { lessonId: r.lessonId, card, body: accepted ? text.accepted : text.declined };
}
