import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from '@/common/infra/domain-events';
import { ar } from '@/common/infra/i18n/server-text';
import type { ChannelCards } from '@/modules/teaching/student-channels/cards';
import { endedCard, lessonMinutes, startedCard } from '@/modules/teaching/student-channels/lesson-live/lesson-room.cards';
import { LessonRoomListener } from '@/modules/teaching/student-channels/lesson-live/lesson-room.listener';
import type { LessonRoomRepo } from '@/modules/teaching/student-channels/lesson-live/lesson-room.repo';
import type { RoomTimes } from '@/modules/teaching/student-channels/lesson-live/lesson-room.types';

const LESSON = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const EVENT_ID = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const TIMES: RoomTimes = {
  id: LESSON,
  starts_at: '2026-12-18T10:00:00+00:00',
  ends_at: '2026-12-18T10:30:00+00:00',
  started_at: '2026-12-18T10:01:00+00:00',
  room_ended_at: '2026-12-18T10:29:40+00:00',
};
const event = <K extends 'lesson_room.started' | 'lesson_room.ended' | 'lesson_room.reopened'>(
  kind: K,
) => ({
  id: EVENT_ID,
  kind,
  payload: { lesson_id: LESSON },
  occurred_at: '2026-12-18T10:01:00.000Z',
});

function boot(times: RoomTimes | null = TIMES) {
  const listeners = new EventListeners();
  const cards = { postOnce: vi.fn(async () => 1) };
  const repo = { roomTimes: vi.fn(async () => times) };
  const listener = new LessonRoomListener(
    listeners,
    cards as unknown as ChannelCards,
    repo as unknown as LessonRoomRepo,
  );
  listener.onModuleInit();
  return { handlers: listeners.handlers(), cards, repo };
}

describe('lesson room cards (pure)', () => {
  it('minutes round to the nearest minute and never go below zero', () => {
    expect(lessonMinutes(TIMES.started_at ?? '', '2026-12-18T10:29:40Z')).toBe(29);
    expect(lessonMinutes('2026-12-18T10:00:00Z', '2026-12-18T10:00:30Z')).toBe(1);
    expect(lessonMinutes('2026-12-18T10:00:00Z', '2026-12-18T09:59:00Z')).toBe(0);
  });

  it('the started card carries the end; the ended card the minutes, or none before a start', () => {
    const run = { lesson_id: LESSON, starts_at: '2026-12-18T10:00:00.000Z' };
    expect(startedCard(TIMES)).toEqual({ type: 'lesson_started', ...run, ends_at: '2026-12-18T10:30:00.000Z' });
    const endedAt = '2026-12-18T10:29:40.000Z';
    expect(endedCard(TIMES)).toEqual({ type: 'lesson_ended', ...run, minutes: 29, ended_at: endedAt });
    expect(endedCard({ ...TIMES, started_at: null })).toBeNull();
    expect(endedCard({ ...TIMES, room_ended_at: null })).toBeNull();
  });
});

describe('LessonRoomListener', () => {
  it('lesson_room.started posts «بدأت الحلقة» once per channel', async () => {
    const { handlers, cards, repo } = boot();
    await handlers['lesson_room.started'](event('lesson_room.started'));
    expect(repo.roomTimes).toHaveBeenCalledWith(LESSON);
    expect(cards.postOnce).toHaveBeenCalledWith({ lessonId: LESSON, card: startedCard(TIMES), body: 'بدأت الحلقة' });
  });

  it('lesson_room.ended posts the minutes once per channel', async () => {
    const { handlers, cards } = boot();
    await handlers['lesson_room.ended'](event('lesson_room.ended'));
    expect(cards.postOnce).toHaveBeenCalledWith({
      lessonId: LESSON,
      card: {
        type: 'lesson_ended',
        lesson_id: LESSON,
        starts_at: '2026-12-18T10:00:00.000Z',
        minutes: 29,
        ended_at: '2026-12-18T10:29:40.000Z',
      },
      body: ar.chatCards.lessonEnded.replace('{minutes}', '29'),
    });
  });

  it('lesson_room.reopened posts «أُعيد فتح الحلقة» once per reopen (the event id)', async () => {
    const { handlers, cards } = boot({ ...TIMES, room_ended_at: null });
    await handlers['lesson_room.reopened'](event('lesson_room.reopened'));
    expect(cards.postOnce).toHaveBeenCalledWith({
      lessonId: LESSON,
      card: {
        type: 'lesson_reopened',
        lesson_id: LESSON,
        starts_at: '2026-12-18T10:00:00.000Z',
        reopen_id: EVENT_ID,
      },
      body: ar.chatCards.lessonReopened,
    });
  });

  it('posts nothing for a lesson gone, nor an end that never started', async () => {
    const gone = boot(null);
    await gone.handlers['lesson_room.started'](event('lesson_room.started'));
    await gone.handlers['lesson_room.ended'](event('lesson_room.ended'));
    await gone.handlers['lesson_room.reopened'](event('lesson_room.reopened'));
    const unstarted = boot({ ...TIMES, started_at: null });
    await unstarted.handlers['lesson_room.ended'](event('lesson_room.ended'));
    expect([...gone.cards.postOnce.mock.calls, ...unstarted.cards.postOnce.mock.calls]).toEqual([]);
  });

  it('a failed post fails the delivery, so the outbox retries it', async () => {
    const { handlers, cards } = boot();
    cards.postOnce.mockRejectedValueOnce(new Error('down'));
    await expect(handlers['lesson_room.started'](event('lesson_room.started'))).rejects.toThrow('down');
  });
});
