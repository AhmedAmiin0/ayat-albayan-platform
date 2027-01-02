import { aLeaveLesson } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../../../core/http';
import { leaveLessonMutations, saveDecisions, type LeaveDecision } from '..';

const id = (n: number) => `a1000000-0000-4000-8000-00000000000${n}`;
const lesson = (n: number) =>
  aLeaveLesson().lesson(id(n), '2027-01-18T14:00:00.000Z', '2027-01-18T15:00:00.000Z').build()
    .lesson;
const DECISIONS: LeaveDecision[] = [
  { choice: 'stand_in', input: { lesson: lesson(1), teacherId: id(9), timeOffId: id(8) } },
  { choice: 'cancel', input: { lesson: lesson(2), reason: 'x', timeOffId: id(8) } },
  { choice: 'keep', input: { lesson: lesson(3), timeOffId: id(8) } },
];
const refused = new ApiError(409, { code: 'proposal_pending' });

/** Answers one request at a time and keeps what was on its way at once. */
function aServer(refuses: (path: string) => boolean, told?: boolean) {
  const log = { paths: [] as string[], open: 0, most: 0 };
  const request = vi.fn(async ({ path }: { path: string }) => {
    log.paths.push(path);
    log.open += 1;
    log.most = Math.max(log.most, log.open);
    await Promise.resolve();
    log.open -= 1;
    if (refuses(path)) throw refused;
    const news = told === undefined ? {} : { told };
    if (path.endsWith('/keep-in-leave')) return news;
    const answer = { ...lesson(1), ...news };
    return path.endsWith('/cancel') ? [answer] : answer;
  });
  return { log, writes: leaveLessonMutations(callWith({ request })) };
}

describe('saveDecisions: one request after the other (docs/83 §5.3)', () => {
  it('sends them in order, never two at once', async () => {
    const { log, writes } = aServer(() => false);
    await saveDecisions({ writes, decisions: DECISIONS });
    expect(log.paths).toEqual([
      `/lessons/${id(1)}/reschedule`,
      `/lessons/${id(2)}/cancel`,
      `/lessons/${id(3)}/keep-in-leave`,
    ]);
    expect(log.most).toBe(1);
  });

  it('goes on after a refusal and answers for each row', async () => {
    const { log, writes } = aServer((path) => path.endsWith('/reschedule'));
    const seen: string[] = [];
    const results = await saveDecisions({
      writes,
      decisions: DECISIONS,
      onResult: ({ lessonId, saved }) => seen.push(`${lessonId} ${String(saved)}`),
    });
    expect(log.paths).toHaveLength(3);
    expect(results).toEqual([
      { lessonId: id(1), saved: false, error: refused },
      { lessonId: id(2), saved: true, choice: 'cancel', told: true },
      { lessonId: id(3), saved: true, choice: 'keep', told: true },
    ]);
    expect(seen).toEqual([`${id(1)} false`, `${id(2)} true`, `${id(3)} true`]);
  });

  it.each([true, false])('says what the server did with the news: told %s', async (told) => {
    const { writes } = aServer(() => false, told);
    const results = await saveDecisions({ writes, decisions: DECISIONS });
    expect(results.map((r) => r.saved && [r.choice, r.told])).toEqual([
      ['stand_in', told],
      ['cancel', told],
      ['keep', told],
    ]);
  });

  it('tells each result before the next request leaves', async () => {
    const { log, writes } = aServer(() => false);
    const sentAtResult: number[] = [];
    await saveDecisions({
      writes,
      decisions: DECISIONS,
      onResult: () => sentAtResult.push(log.paths.length),
    });
    expect(sentAtResult).toEqual([1, 2, 3]);
  });

  it('with nothing decided asks nothing', async () => {
    const { log, writes } = aServer(() => false);
    await expect(saveDecisions({ writes, decisions: [] })).resolves.toEqual([]);
    expect(log.paths).toEqual([]);
  });
});
