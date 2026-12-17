import {
  teacherLessonProblem,
  teacherLessonWrites,
  type TeacherWritePorts,
} from '../../../teaching/lessons';
import type { AnswerMutation, CardAnswers, RequestAnswerOptions } from './card-answers.types';
import { lessonLiveKeys } from './lesson-live.keys';

/**
 * The teacher's answers to a family's reschedule request card (docs/72 Part 7 item 2): accept
 * runs the reschedule, either answer posts a card back; after one, the lesson windows re-read.
 */
export function requestAnswerOptions(ports: TeacherWritePorts): RequestAnswerOptions {
  const writes = teacherLessonWrites(ports);
  const onSuccess = () => Promise.all(lessonLiveKeys.windows().map((key) => ports.invalidate(key)));
  return {
    accept: { ...writes.acceptRequest, onSuccess },
    decline: { ...writes.declineRequest, onSuccess },
  };
}

/** The thread's card actions from the two answer mutations, and the last refusal. */
export function cardAnswerActions(m: {
  accept: AnswerMutation;
  decline: AnswerMutation;
}): CardAnswers {
  const waiting = [m.accept, m.decline].find((x) => x.isPending)?.variables?.requestId ?? null;
  const failed = m.accept.error ?? m.decline.error;
  return {
    cards: {
      onAccept: (card) => m.accept.mutate({ requestId: card.request_id }),
      onDecline: (card, note) =>
        m.decline.mutate({ requestId: card.request_id, ...(note ? { note } : {}) }),
      pendingRequestId: waiting,
    },
    problem: failed ? teacherLessonProblem(failed) : null,
  };
}
