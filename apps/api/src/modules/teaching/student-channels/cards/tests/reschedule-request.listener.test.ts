import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from '@/common/infra/domain-events';
import type { ChannelCards } from '@/modules/teaching/student-channels/cards/channel-cards.service';
import type { RescheduleCardsRepo } from '@/modules/teaching/student-channels/cards/reschedule-cards.repo';
import type { PushService } from '@/common/push/push.service';
import type { RescheduleRequest } from '@/modules/teaching/student-channels/cards/reschedule-cards.types';
import { RescheduleRequestListener } from '@/modules/teaching/student-channels/cards/reschedule-request.listener';

const REQUEST = '00000000-0000-4000-8000-0000000000f7';
const LESSON = '00000000-0000-4000-8000-0000000000d1';
const EVENT = '00000000-0000-5000-8000-0000000000e1';
const STUDENT = '00000000-0000-4000-8000-0000000000a1';
const TIMES: RescheduleRequest = {
  id: REQUEST,
  lessonId: LESSON,
  proposedStartsAt: '2026-10-05T15:00:00+00:00',
  lessonStartsAt: '2026-10-04T14:00:00+00:00',
  movedStartsAt: null,
  askerStudentIds: [],
  studentNames: ['سلمى'],
  teacher: { profileId: 'p-teacher', tz: 'Africa/Cairo' },
};
const envelope = { id: EVENT, occurred_at: '2026-10-02T10:00:00.000Z' };
const created = {
  ...envelope,
  kind: 'reschedule_request.created' as const,
  payload: { request_id: REQUEST, lesson_id: LESSON },
};
const answered = (accepted: boolean) => ({
  ...envelope,
  kind: 'reschedule_request.answered' as const,
  payload: { request_id: REQUEST, lesson_id: LESSON, accepted },
});

function setup(times: RescheduleRequest | null = TIMES, posted = false) {
  const repo = { request: vi.fn(async () => times), posted: vi.fn(async () => posted) };
  const cards = {
    post: vi.fn(async (_post: object) => 1),
    postToStudents: vi.fn(async (_post: object) => 1),
  };
  const push = { notifyProfiles: vi.fn(async (_target: object) => undefined) };
  const listeners = new EventListeners();
  const listener = new RescheduleRequestListener(listeners, cards as unknown as ChannelCards, {
    repo: repo as unknown as RescheduleCardsRepo,
    push: push as unknown as PushService,
  });
  listener.onModuleInit();
  return { listeners, cards, repo, push };
}

describe('RescheduleRequestListener (docs/72 Part 7 item 2)', () => {
  it('a new family request posts the reschedule_request card into the lesson chat', async () => {
    const { listeners, cards, repo } = setup();
    await listeners.handlers()['reschedule_request.created'](created);
    expect(repo.posted).toHaveBeenCalledWith({ requestId: REQUEST, type: 'reschedule_request' });
    expect(cards.post).toHaveBeenCalledWith({
      lessonId: LESSON,
      card: {
        type: 'reschedule_request',
        request_id: REQUEST,
        lesson_id: LESSON,
        proposed_starts_at: '2026-10-05T15:00:00.000Z',
      },
      body: expect.any(String),
    });
  });

  it('an accepted answer carries the moved lesson start', async () => {
    const { listeners, cards } = setup({ ...TIMES, movedStartsAt: '2026-10-05T16:00:00+00:00' });
    await listeners.handlers()['reschedule_request.answered'](answered(true));
    expect(cards.post).toHaveBeenCalledWith(
      expect.objectContaining({
        card: {
          type: 'reschedule_answer',
          request_id: REQUEST,
          lesson_id: LESSON,
          accepted: true,
          starts_at: '2026-10-05T16:00:00.000Z',
        },
      }),
    );
  });

  it('a declined answer carries the kept start, with its own fallback text', async () => {
    const { listeners, cards } = setup();
    await listeners.handlers()['reschedule_request.answered'](answered(false));
    const [post] = cards.post.mock.calls[0] ?? [];
    expect(post).toMatchObject({
      card: { accepted: false, starts_at: '2026-10-04T14:00:00.000Z' },
    });
  });

  it('accepted before the move is linked: the asked start', async () => {
    const { listeners, cards } = setup();
    await listeners.handlers()['reschedule_request.answered'](answered(true));
    expect(cards.post.mock.calls[0]?.[0]).toMatchObject({
      card: { starts_at: '2026-10-05T15:00:00.000Z' },
    });
  });

  it('a repeated delivery finds its card and posts nothing', async () => {
    const { listeners, cards } = setup(TIMES, true);
    await listeners.handlers()['reschedule_request.created'](created);
    await listeners.handlers()['reschedule_request.answered'](answered(true));
    expect(cards.post).not.toHaveBeenCalled();
  });

  it('a request that is gone posts nothing', async () => {
    const { listeners, cards, push } = setup(null);
    await listeners.handlers()['reschedule_request.created'](created);
    expect(cards.post).not.toHaveBeenCalled();
    expect(push.notifyProfiles).not.toHaveBeenCalled();
  });

  it('a group lesson: the cards go to the asking student’s chat only', async () => {
    const { listeners, cards } = setup({ ...TIMES, askerStudentIds: [STUDENT] });
    await listeners.handlers()['reschedule_request.created'](created);
    await listeners.handlers()['reschedule_request.answered'](answered(false));
    expect(cards.post).not.toHaveBeenCalled();
    const sent = cards.postToStudents.mock.calls.map(([p]) => p);
    expect(sent).toMatchObject([
      { studentIds: [STUDENT], card: { type: 'reschedule_request' } },
      { studentIds: [STUDENT], card: { type: 'reschedule_answer' } },
    ]);
  });
});

describe('the teacher hears of a new family request in every chat mode', () => {
  it('a bell and push to the lesson’s teacher, keyed by the event (a repeat is no-op)', async () => {
    const { listeners, push } = setup(TIMES, true);
    await listeners.handlers()['reschedule_request.created'](created);
    expect(push.notifyProfiles).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'lesson_rescheduled',
        subject: `reschedule_request:${EVENT}`,
        profileIds: ['p-teacher'],
        data: { lessonId: LESSON },
        vars: expect.objectContaining({ student: 'سلمى' }),
      }),
    );
  });

  it('an answer or a teacher without a login sends none', async () => {
    const { listeners, push } = setup({ ...TIMES, teacher: { profileId: null, tz: 'UTC' } });
    await listeners.handlers()['reschedule_request.created'](created);
    await listeners.handlers()['reschedule_request.answered'](answered(true));
    expect(push.notifyProfiles).toHaveBeenCalledTimes(1);
    expect(push.notifyProfiles.mock.calls[0]?.[0]).toMatchObject({ profileIds: [] });
  });
});
