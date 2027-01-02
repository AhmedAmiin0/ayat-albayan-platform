import { describe, expect, it } from 'vitest';
import {
  event,
  GUARDIAN_ID,
  LESSON_ID,
  nobody,
  services,
} from '@/modules/messaging/webhook/tests/webhook.fakes';

const NEW_LESSON = '00000000-0000-4000-8000-0000000000b2';
const OTHER_LESSON = '00000000-0000-4000-8000-0000000000b3';
const guardian = { ...nobody(), guardian: { id: GUARDIAN_ID, name: 'ولي أمر تجربة' } };
const YES = event({ body: 'نعم' });

interface World {
  on?: boolean;
  /** The lessons of our messages, the latest first. */
  asked?: { lesson_id: string; open: boolean }[];
  before?: [string, string[]][];
}

/** LESSON_ID was reminded of last and moved; OTHER_LESSON was reminded of before and is open. */
const REMINDED = [
  { lesson_id: LESSON_ID, open: false },
  { lesson_id: OTHER_LESSON, open: true },
];

function world({ on = true, asked = REMINDED, before = [[NEW_LESSON, [LESSON_ID]]] }: World = {}) {
  const s = services();
  s.queries.identify.mockResolvedValue(guardian);
  s.queries.recentLessonOutbound.mockResolvedValue(OTHER_LESSON);
  s.queries.recentLessons.mockResolvedValue(asked);
  s.queries.tookAPlace.mockResolvedValue(before.map(([id]) => id));
  s.sameHour.follows.mockResolvedValue(on);
  s.sameHour.before.mockResolvedValue(new Map(before));
  return s;
}
const confirmed = async (s: ReturnType<typeof world>) => {
  await s.inbound.handle(YES);
  return s.lessons.confirm.mock.calls.map(([{ lessonId }]) => lessonId);
};

describe('a typed yes after a stand-in was set (docs/83 §5.7)', () => {
  it('confirms the lesson that took the place of the reminded one, and no other', async () => {
    const s = world();
    expect(await confirmed(s)).toEqual([NEW_LESSON]);
    expect(s.queries.stored[0]?.lesson_id).toBe(NEW_LESSON);
    const since = new Date(YES.at.getTime() - 48 * 3_600_000);
    expect(s.queries.tookAPlace).toHaveBeenCalledWith({ guardianId: GUARDIAN_ID, since });
  });

  it('through a second stand-in as well', async () => {
    const before: World['before'] = [[NEW_LESSON, ['middle', LESSON_ID]]];
    expect(await confirmed(world({ before }))).toEqual([NEW_LESSON]);
  });

  it('a lesson that moved to another hour is passed over, as before', async () => {
    expect(await confirmed(world({ before: [] }))).toEqual([OTHER_LESSON]);
  });

  it('the latest message wins: an open lesson reminded of later is the one meant', async () => {
    expect(await confirmed(world({ asked: REMINDED.toReversed() }))).toEqual([OTHER_LESSON]);
  });

  it('nothing asked within the window: nothing is confirmed', async () => {
    expect(await confirmed(world({ asked: [] }))).toEqual([]);
  });

  it('the part off: today’s one question, and no other', async () => {
    const s = world({ on: false });
    expect(await confirmed(s)).toEqual([OTHER_LESSON]);
    expect(s.queries.recentLessons).not.toHaveBeenCalled();
    expect(s.queries.tookAPlace).not.toHaveBeenCalled();
  });
});
