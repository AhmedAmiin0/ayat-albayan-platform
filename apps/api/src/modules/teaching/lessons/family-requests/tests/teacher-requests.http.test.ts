import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LESSON_ID,
  lessonRow,
  OTHER_TEACHER_ID,
  TEACHER,
} from '@/modules/teaching/lessons/lessons.fakes';
import { RequestDeclinePush } from '@/modules/teaching/lessons/proposals/request-decline.push';
import { lessonsApp } from '@/modules/teaching/lessons/test-app';

// docs/72 Part 7 item 2: the lesson's own teacher accepts or declines a family request.

type Harness = Awaited<ReturnType<typeof lessonsApp>>;
const REQUEST = '00000000-0000-4000-8000-0000000000f7';
const PROPOSED = '2026-10-05T15:00:00.000Z';
const familyAsk = {
  id: REQUEST,
  lesson_id: LESSON_ID,
  proposed_starts_at: PROPOSED,
  status: 'pending',
  note: 'عندنا سفر',
  requested_by: 'family',
  created_by: 'g0000000-0000-4000-8000-000000000003',
};
const BEFORE = new Date('2026-10-02T10:00:00Z');

describe('POST /teachers/me/requests/:id/accept | decline (docs/72 Part 7 item 2)', () => {
  let h: Harness;
  let declined: { notify: ReturnType<typeof vi.fn<(p: object) => Promise<void>>> };
  beforeAll(async () => {
    h = await lessonsApp();
    declined = { notify: vi.fn(async (_p: object) => undefined) };
  });
  afterAll(() => h.app.close());
  beforeEach(() => {
    h.reset();
    vi.useFakeTimers({ now: BEFORE, toFake: ['Date'] });
    h.proposals.get.mockResolvedValue(familyAsk);
    // The family's decline push has its own tests (request-decline.push.test.ts).
    vi.spyOn(h.app.get(RequestDeclinePush), 'notify').mockImplementation(declined.notify);
  });
  afterEach(() => vi.useRealTimers());

  const answer = (verb: 'accept' | 'decline', body?: object) =>
    h.call({
      method: 'POST',
      url: `/teachers/me/requests/${REQUEST}/${verb}`,
      token: 'teacher',
      body,
    });

  it('accept claims the request and moves her lesson to the asked time, the note as the reason', async () => {
    expect((await answer('accept')).statusCode).toBe(200);
    expect(h.proposals.decide).toHaveBeenCalledWith(REQUEST, {
      status: 'approved',
      decided_by: TEACHER.id,
    });
    const change = h.writer.apply.mock.calls[0]?.[0];
    expect(change.lessons[0]).toMatchObject({ starts_at: PROPOSED, override_reason: null });
    expect(change.changes[0]).toMatchObject({ id: LESSON_ID, cancel_reason: familyAsk.note });
    expect(h.proposals.link).toHaveBeenCalledWith(REQUEST, change.lessons[0].id);
  });

  it('accept over a clash → 409 conflict, the claim handed back, nothing moved', async () => {
    h.checker.check.mockResolvedValue([
      { kind: 'teacher_busy', startsAt: PROPOSED, endsAt: PROPOSED },
    ]);
    const res = await answer('accept');
    expect([res.statusCode, res.json().code]).toEqual([409, 'conflict']);
    expect(h.proposals.release).toHaveBeenCalledWith(REQUEST);
    expect(h.writer.apply).not.toHaveBeenCalled();
  });

  it('accept once the lesson started → 409 lesson_started; a passed asked time → 400', async () => {
    vi.setSystemTime(new Date('2026-10-04T14:00:00Z'));
    const started = await answer('accept');
    expect([started.statusCode, started.json().code]).toEqual([409, 'lesson_started']);
    vi.setSystemTime(BEFORE);
    h.proposals.get.mockResolvedValue({ ...familyAsk, proposed_starts_at: '2026-10-01T10:00:00Z' });
    const past = await answer('accept');
    expect([past.statusCode, past.json().code]).toEqual([400, 'date_in_past']);
    expect(h.proposals.decide).not.toHaveBeenCalled();
  });

  it('decline keeps the time and stores her note', async () => {
    expect((await answer('decline', { note: 'لا يناسبني' })).statusCode).toBe(200);
    expect(h.proposals.decide).toHaveBeenCalledWith(REQUEST, {
      status: 'rejected',
      decided_by: TEACHER.id,
      decision_note: 'لا يناسبني',
    });
    expect(declined.notify).toHaveBeenCalledWith(expect.objectContaining({ id: REQUEST }));
    expect(h.writer.apply).not.toHaveBeenCalled();
  });

  it("another teacher's lesson → 403; her own proposal or an unknown id → 404", async () => {
    h.lessons.get.mockResolvedValue(lessonRow({ teacher_id: OTHER_TEACHER_ID }));
    expect((await answer('accept')).statusCode).toBe(403);
    expect((await answer('decline')).statusCode).toBe(403);
    h.lessons.get.mockResolvedValue(lessonRow());
    h.proposals.get
      .mockResolvedValueOnce({ ...familyAsk, requested_by: 'teacher' })
      .mockResolvedValueOnce(null);
    const codes = [await answer('accept'), await answer('decline')].map((r) => [
      r.statusCode,
      r.json().code,
    ]);
    expect(codes).toEqual([
      [404, 'request_not_found'],
      [404, 'request_not_found'],
    ]);
    expect(h.proposals.decide).not.toHaveBeenCalled();
  });

  it('an answered request → 409 proposal_decided', async () => {
    h.proposals.get.mockResolvedValue({ ...familyAsk, status: 'rejected' });
    const res = await answer('decline');
    expect([res.statusCode, res.json().code]).toEqual([409, 'proposal_decided']);
  });

  it('teachers only: a guardian is 403', async () => {
    const res = await h.call({
      method: 'POST',
      url: `/teachers/me/requests/${REQUEST}/accept`,
      token: 'guardian',
    });
    expect(res.statusCode).toBe(403);
  });
});
