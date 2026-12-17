import type { EventOf } from '@ab/shared';
import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events';
import { ChannelCards } from './channel-cards.service';
import type { CardPost } from './channel-cards.types';
import { answerCardPost, requestCardPost } from './reschedule-cards';
import { RescheduleCardsRepo } from './reschedule-cards.repo';

type Created = EventOf<'reschedule_request.created'>;
type Answered = EventOf<'reschedule_request.answered'>;

/**
 * A family request shows in the lesson's chat as a card, and so does its answer (docs/72 Part 7
 * item 2). Idempotent: a repeated delivery finds its card already posted and posts nothing.
 */
@Injectable()
export class RescheduleRequestListener implements OnModuleInit {
  constructor(
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(ChannelCards) private readonly cards: ChannelCards,
    @Inject(RescheduleCardsRepo) private readonly repo: RescheduleCardsRepo,
  ) {}

  onModuleInit(): void {
    this.listeners.register({
      'reschedule_request.created': (e) => this.created(e),
      'reschedule_request.answered': (e) => this.answered(e),
    });
  }

  async created(e: Created): Promise<void> {
    const request = await this.repo.request(e.payload.request_id);
    if (request) await this.postOnce(request.id, requestCardPost(request));
  }

  async answered(e: Answered): Promise<void> {
    const request = await this.repo.request(e.payload.request_id);
    if (request) await this.postOnce(request.id, answerCardPost(request, e.payload.accepted));
  }

  private async postOnce(requestId: string, post: CardPost): Promise<void> {
    if (await this.repo.posted({ requestId, type: post.card.type })) return;
    await this.cards.post(post);
  }
}
