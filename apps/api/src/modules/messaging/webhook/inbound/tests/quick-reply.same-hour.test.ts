import { describe, expect, it } from 'vitest';
import {
  event,
  GUARDIAN_ID,
  LESSON_ID,
  nobody,
  outbound,
  services,
} from '@/modules/messaging/webhook/tests/webhook.fakes';

const NEW_LESSON = '00000000-0000-4000-8000-0000000000b2';
const guardian = { ...nobody(), guardian: { id: GUARDIAN_ID, name: 'ولي أمر تجربة' } };
const BUTTON = event({ type: 'button', body: 'نعم', replyKey: `confirm:${LESSON_ID}` });
const ANSWER = event({ body: 'نعم', replyTo: 'wamid.OUT1' });

/** Our message was about LESSON_ID, which has moved; `next` took its place at the same hour. */
function moved(next: string | null, theirs: readonly string[] = [LESSON_ID, NEW_LESSON]) {
  const s = services();
  s.queries.identify.mockResolvedValue(guardian);
  s.queries.outboundByWaId.mockResolvedValue(outbound({ lesson_id: LESSON_ID }));
  s.queries.guardianLesson.mockImplementation(async ({ lessonId }) =>
    theirs.includes(lessonId)
      ? { id: lessonId, status: lessonId === LESSON_ID ? 'rescheduled' : 'scheduled' }
      : null,
  );
  s.sameHour.follows.mockResolvedValue(true);
  s.sameHour.after.mockResolvedValue(next);
  return s;
}

describe('a yes to a message sent before a stand-in was set (docs/83 §5.7)', () => {
  it.each([
    ['our button', BUTTON],
    ['an answer to our message', ANSWER],
  ])(
    '%s confirms the lesson that took its place, and the message is linked to it',
    async (_, m) => {
      const s = moved(NEW_LESSON);
      await s.inbound.handle(m);
      expect(s.sameHour.after).toHaveBeenCalledWith({ id: LESSON_ID, status: 'rescheduled' });
      expect(s.lessons.confirm).toHaveBeenCalledExactlyOnceWith({
        lessonId: NEW_LESSON,
        actor: null,
      });
      expect(s.queries.stored[0]?.lesson_id).toBe(NEW_LESSON);
    },
  );

  it.each([
    ['another hour, or the part is off', null, undefined],
    ['the family is not on the new lesson', NEW_LESSON, [LESSON_ID]],
  ])('%s: the lesson of the message, as before', async (_, next, theirs) => {
    for (const m of [BUTTON, ANSWER]) {
      const s = moved(next, theirs);
      await s.inbound.handle(m);
      expect(s.lessons.confirm).toHaveBeenCalledExactlyOnceWith({
        lessonId: LESSON_ID,
        actor: null,
      });
    }
  });

  it('the part off: an answer to our message is its lesson, with no further read', async () => {
    const s = moved(NEW_LESSON);
    s.sameHour.follows.mockResolvedValue(false);
    await s.inbound.handle(ANSWER);
    expect(s.queries.guardianLesson).not.toHaveBeenCalled();
    expect(s.lessons.confirm).toHaveBeenCalledExactlyOnceWith({ lessonId: LESSON_ID, actor: null });
  });

  it('another family’s lesson is not followed', async () => {
    const s = moved(NEW_LESSON, []);
    await s.inbound.handle(BUTTON);
    expect(s.sameHour.after).not.toHaveBeenCalled();
    expect(s.lessons.confirm).not.toHaveBeenCalled();
  });
});
