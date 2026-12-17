import { describe, expect, it } from 'vitest';
import {
  ADMIN_ACTOR,
  FAMILY,
  fakeGate,
  fakeKit,
  fakeLessons,
  SALES_ACTOR,
  teacherActor,
} from '@/modules/messaging/calls/calls.fakes';
import type { CallLessonsRepo } from '@/modules/messaging/calls/store/call-lessons.repo';
import { CallsSweeper } from './calls.sweeper';
import { OutboundCalls } from './outbound.service';

const input = { phone: FAMILY, sdp: 'v=0 offer', clientRequestId: '11111111-1111-4111-8111-1111111111a1' };

function setup(lessons = fakeLessons()) {
  const t = fakeKit();
  const repo = lessons as unknown as CallLessonsRepo;
  const calls = new OutboundCalls(t.kit, fakeGate(), new CallsSweeper(t.kit), repo);
  return { ...t, lessons, calls };
}

describe('a teacher rings a family only in a lesson window (docs/72 Part 7 item 3)', () => {
  it('a lesson with that phone’s student is open now: the call goes out', async () => {
    const { calls, lessons } = setup();
    await expect(calls.start(teacherActor([FAMILY]), input)).resolves.toMatchObject({
      status: 'connecting',
    });
    expect(lessons.lessonsNear).toHaveBeenCalledWith(
      expect.objectContaining({ teacherId: 'tch1', phone: FAMILY, now: expect.any(Date) }),
    );
  });

  it('the next lesson is later: 403 outside_lesson_window with its edges, nothing rings', async () => {
    const { calls, api, queries } = setup(fakeLessons(false));
    await expect(calls.start(teacherActor([FAMILY]), input)).rejects.toMatchObject({
      status: 403,
      response: {
        code: 'outside_lesson_window',
        opens_at: expect.any(String),
        closes_at: expect.any(String),
      },
    });
    expect([api.connect.mock.calls.length, queries.rows.size]).toEqual([0, 0]);
  });

  it('no lesson ahead at all: 403 outside_lesson_window without edges', async () => {
    const none = { lessonsNear: fakeLessons().lessonsNear.mockResolvedValue([]) };
    const { calls } = setup(none);
    await expect(calls.start(teacherActor([FAMILY]), input)).rejects.toMatchObject({
      response: { code: 'outside_lesson_window', opens_at: null, closes_at: null },
    });
  });

  it('staff ring at any time; their calls read no lesson', async () => {
    const { calls, lessons } = setup(fakeLessons(false));
    await expect(calls.start(ADMIN_ACTOR, input)).resolves.toMatchObject({ status: 'connecting' });
    const other = { ...input, clientRequestId: '11111111-1111-4111-8111-1111111111a2' };
    await expect(setup(fakeLessons(false)).calls.start(SALES_ACTOR, other)).resolves.toBeTruthy();
    expect(lessons.lessonsNear).not.toHaveBeenCalled();
  });
});
