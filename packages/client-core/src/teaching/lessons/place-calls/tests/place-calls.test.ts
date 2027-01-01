import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { lessonPlaceCalls } from '..';

const ID = '00000000-0000-4000-8000-000000000001';
const AT = '2026-10-06T15:30:00.000Z';
const SEEN = {
  ...{ startsAt: AT, endsAt: AT, teacherId: ID, ruleId: ID },
  ...{ studentIds: [ID], lessons: 4 },
};
const ASK = { studentId: ID, scope: 'remaining' as const, seen: SEEN, clientRequestId: ID };

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  return { calls: lessonPlaceCalls(callWith({ request })), request };
};

describe('lessonPlaceCalls (R-SCH-13)', () => {
  it('asks what each choice touches for that student', async () => {
    const answer = {
      ...{ remaining: 4, owner: false, package: null, family_told: true },
      has_files: { one: false, remaining: false },
    };
    const { calls, request } = clientAnswering(answer);
    await expect(calls.preview({ id: ID }, { studentId: ID, action: 'add' })).resolves.toEqual(
      answer,
    );
    const path = `/lessons/${ID}/student-places?studentId=${ID}&action=add`;
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', path }));
  });

  it('reads who is on the lesson or on its weekly rule alone', async () => {
    const student = { id: ID, name: 'ليان', code: null, counted: false, on_lesson: false };
    const { calls, request } = clientAnswering({ students: [student] });
    await expect(calls.students({ id: ID })).resolves.toEqual({ students: [student] });
    const path = `/lessons/${ID}/students`;
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', path }));
  });

  it('adds with the money choice, removes without one', async () => {
    const answer = { lessons: 4, family_told: false };
    const { calls, request } = clientAnswering(answer);
    await expect(calls.add({ id: ID }, { ...ASK, counted: false })).resolves.toEqual(answer);
    await expect(calls.remove({ id: ID }, ASK)).resolves.toEqual(answer);
    expect(request).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        path: `/lessons/${ID}/students`,
        body: { ...ASK, counted: false },
      }),
    );
    expect(request).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ path: `/lessons/${ID}/students/remove`, body: ASK }),
    );
  });
});
