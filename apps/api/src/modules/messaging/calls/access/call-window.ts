import { lessonWindow, nextWindowLesson, type WindowLesson } from '@ab/schedule';
import { HttpException, HttpStatus } from '@nestjs/common';

const CODE = 'outside_lesson_window';

/** No lesson ahead: closed, with no edges to show. */
const NO_WINDOW = { state: 'closed', opens_at: null, closes_at: null } as const;

/**
 * 403 outside_lesson_window, the classroom join gate's answer (docs/72 Part 7 item 3): a teacher
 * rings a family only while one of their lessons with that family's student is open (15 minutes
 * before its start to its end, the server's clock); the next lesson's edges come back, or none.
 */
export function assertCallWindow(lessons: readonly WindowLesson[], now: Date): void {
  const next = nextWindowLesson(lessons, now);
  const w = next ? lessonWindow(next, now) : NO_WINDOW;
  if (w.state === 'open') return;
  const edges = { opens_at: w.opens_at, closes_at: w.closes_at };
  throw new HttpException({ code: CODE, message: CODE, ...edges }, HttpStatus.FORBIDDEN);
}
