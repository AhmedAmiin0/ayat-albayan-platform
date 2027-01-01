import { createHash } from 'node:crypto';
import type { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { conflict } from '@/common/http/errors';
import {
  aLesson,
  GUARDIAN_PROFILE,
  LESSON_ID,
  NOW,
  person,
  RING_ID,
  STUDENT_ID,
  TEACHER_PROFILE,
  toStudent,
  toTeacher,
} from './lesson-call.builder';
import { dayRing, fakeCall } from './lesson-call.fakes';

const refusal = async (p: Promise<unknown>) => {
  const e = (await p.catch((err: unknown) => err)) as HttpException;
  return [e.getStatus(), (e.getResponse() as { code: string }).code];
};

describe('LessonCallService.state: the button, decided on the server clock', () => {
  it('answers server_now, the caps and no last ring on a fresh day', async () => {
    const { service } = fakeCall();
    expect(await service.state(toStudent(), NOW)).toEqual({
      server_now: NOW.toISOString(),
      can_ring: true,
      refusal: null,
      rings_left: 2,
      daily_max: 2,
      ring_seconds: 30,
      last: null,
    });
  });

  it('counts the academy day of the side and the student, and names its latest ring', async () => {
    const last = dayRing({ state: 'declined' });
    const { service, repo } = fakeCall({ today: [last, dayRing()] });
    const state = await service.state(toStudent(), NOW);
    expect(state).toMatchObject({ can_ring: false, refusal: 'daily_limit', rings_left: 0, last });
    expect(repo.today).toHaveBeenCalledWith({
      studentId: STUDENT_ID,
      direction: 'to_student',
      day: '2026-10-05',
    });
  });

  it('the academy day is the academy zone’s calendar day, not UTC', async () => {
    const { service, repo } = fakeCall({ settings: { academy_timezone: 'Asia/Riyadh' } });
    await service.state(toStudent(), new Date('2026-10-05T22:30:00Z'));
    expect(repo.today).toHaveBeenCalledWith(expect.objectContaining({ day: '2026-10-06' }));
  });

  it('the callee inside: already_in_room for that side only', async () => {
    const inside = [person({ role: 'teacher', user_id: TEACHER_PROFILE })];
    const { service } = fakeCall({ inside });
    expect((await service.state(toTeacher(), NOW)).refusal).toBe('already_in_room');
    expect((await service.state(toStudent(), NOW)).refusal).toBeNull();
  });

  it('switched off: call_disabled', async () => {
    const { service } = fakeCall({ settings: { lesson_call_enabled: false } });
    expect(await service.state(toStudent(), NOW)).toMatchObject({ refusal: 'call_disabled' });
  });
});

describe('a teacher with no meeting mode follows the academy’s own (meeting_link_auto)', () => {
  const lesson = aLesson().onMeet().with({ meeting_mode: null }).build();
  const state = (meeting_link_auto: boolean) =>
    fakeCall({ settings: { meeting_link_auto } }).service.state(toStudent({ lesson }), NOW);

  it('off: the lesson is on Meet, so there is no call; on: it is in our room', async () => {
    expect(await state(false)).toMatchObject({ can_ring: false, refusal: 'call_disabled' });
    expect(await state(true)).toMatchObject({ can_ring: true, refusal: null });
  });
});

describe('LessonCallService.ring', () => {
  it('each refusal answers its own code: 403, or 409 for the day', async () => {
    const off = fakeCall({ settings: { lesson_call_enabled: false } }).service;
    expect(await refusal(off.ring(toStudent(), NOW))).toEqual([403, 'call_disabled']);
    const late = toStudent({ lesson: aLesson().ended().build() });
    expect(await refusal(fakeCall().service.ring(late, NOW))).toEqual([403, 'call_window_closed']);
    const inside = [person({ user_id: GUARDIAN_PROFILE })];
    const busy = fakeCall({ inside }).service;
    expect(await refusal(busy.ring(toStudent(), NOW))).toEqual([403, 'already_in_room']);
    const spent = fakeCall({ today: [dayRing(), dayRing()] }).service;
    expect(await refusal(spent.ring(toStudent(), NOW))).toEqual([409, 'daily_limit']);
  });

  it('a refusal writes and rings nothing', async () => {
    const { service, repo, notifyProfiles } = fakeCall({ today: [dayRing(), dayRing()] });
    await service.ring(toStudent(), NOW).catch(() => undefined);
    expect(repo.insert).not.toHaveBeenCalled();
    expect(notifyProfiles).not.toHaveBeenCalled();
  });

  it('inserts the day’s next number, the ring’s end and only the token’s sha256', async () => {
    const { service, repo, notifyProfiles } = fakeCall({ today: [dayRing()] });
    const started = await service.ring(toStudent(), NOW);
    expect(started).toEqual({
      ring_id: RING_ID,
      rings_left: 0,
      ends_at: '2026-10-05T16:10:30.000Z',
    });
    expect(repo.insert).toHaveBeenCalledWith({
      lesson_id: LESSON_ID,
      student_id: STUDENT_ID,
      direction: 'to_student',
      caller_profile_id: TEACHER_PROFILE,
      academy_day: '2026-10-05',
      seq: 2,
      decline_token_hash: expect.stringMatching(/^[0-9a-f]{64}$/),
      ends_at: '2026-10-05T16:10:30.000Z',
    });
    const token = notifyProfiles.mock.calls[0]?.[0].deviceData?.token ?? '';
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const hash = createHash('sha256').update(token).digest('hex');
    expect(repo.insert.mock.calls[0]).toEqual([
      expect.objectContaining({ decline_token_hash: hash }),
    ]);
  });

  it('a racing press refused by the day key answers 409 daily_limit and rings nobody', async () => {
    const { service, notifyProfiles } = fakeCall({ inserted: conflict('daily_limit') });
    expect(await refusal(service.ring(toStudent(), NOW))).toEqual([409, 'daily_limit']);
    expect(notifyProfiles).not.toHaveBeenCalled();
  });
});
