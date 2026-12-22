import type { ChannelCard } from '@ab/shared';
import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events';
import { ar } from '@/common/infra/i18n/server-text';
import { ChannelCards } from '@/modules/teaching/student-channels/cards';
import { endedCard, reopenedCard, startedCard } from './lesson-room.cards';
import { LessonRoomRepo } from './lesson-room.repo';
import type { RoomTimes } from './lesson-room.types';

type Built = { card: ChannelCard; body: string } | null;

/** The plain text an app that cannot draw cards shows (chatCards in ar.json, overrides apply). */
const started = (l: RoomTimes): Built => ({
  card: startedCard(l),
  body: ar.chatCards.lessonStarted,
});
const ended = (l: RoomTimes): Built => {
  const card = endedCard(l);
  const body = (minutes: number) => ar.chatCards.lessonEnded.replace('{minutes}', String(minutes));
  return card && { card, body: body(card.minutes) };
};

const reopened =
  (reopenId: string) =>
  (l: RoomTimes): Built => ({
    card: reopenedCard(l, reopenId),
    body: ar.chatCards.lessonReopened,
  });

/**
 * lesson_room.started / ended (migration 20261218000250) and reopened (20261229000110) → a card in
 * each student's chat. The card row is the clients' Realtime notice; postOnce keeps a repeated
 * delivery from posting twice.
 */
@Injectable()
export class LessonRoomListener implements OnModuleInit {
  constructor(
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(ChannelCards) private readonly cards: ChannelCards,
    @Inject(LessonRoomRepo) private readonly repo: LessonRoomRepo,
  ) {}

  onModuleInit(): void {
    this.listeners.register({
      'lesson_room.started': (e) => this.post(e.payload.lesson_id, started),
      'lesson_room.ended': (e) => this.post(e.payload.lesson_id, ended),
      'lesson_room.reopened': (e) => this.post(e.payload.lesson_id, reopened(e.id)),
    });
  }

  private async post(lessonId: string, build: (l: RoomTimes) => Built): Promise<void> {
    const times = await this.repo.roomTimes(lessonId);
    const built = times ? build(times) : null;
    if (!built) return;
    await this.cards.postOnce({ lessonId, ...built });
  }
}
