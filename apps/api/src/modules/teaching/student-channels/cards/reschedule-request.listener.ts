import type { EventOf } from '@ab/shared';
import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events';
import { PushService } from '@/common/push/push.service';
import { ChannelCards } from './channel-cards.service';
import type { CardPost } from './channel-cards.types';
import { answerCardPost, requestCardPost } from './reschedule-cards';
import { RescheduleCardsRepo } from './reschedule-cards.repo';
import type { RescheduleRequest } from './reschedule-cards.types';
import { teacherRequestPush } from './reschedule-teacher.push';

type Created = EventOf<'reschedule_request.created'>;
type Answered = EventOf<'reschedule_request.answered'>;

/** The listener's reads and the push, grouped (max-params). */
@Injectable()
export class RescheduleListenerDeps {
  constructor(
    @Inject(RescheduleCardsRepo) readonly repo: RescheduleCardsRepo,
    @Inject(PushService) readonly push: PushService,
  ) {}
}

/**
 * A family request shows in the chat as a card, and so does its answer (docs/72 Part 7 item 2):
 * in the asking student's chat (a group lesson's other families never see it), lesson-wide when
 * the asker is unknown. A new request also rings the teacher. Idempotent: a repeated delivery
 * finds its card already posted, and its push row by the event id.
 */
@Injectable()
export class RescheduleRequestListener implements OnModuleInit {
  constructor(
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(ChannelCards) private readonly cards: ChannelCards,
    @Inject(RescheduleListenerDeps) private readonly deps: RescheduleListenerDeps,
  ) {}

  onModuleInit(): void {
    this.listeners.register({
      'reschedule_request.created': (e) => this.created(e),
      'reschedule_request.answered': (e) => this.answered(e),
    });
  }

  async created(e: Created): Promise<void> {
    const request = await this.deps.repo.request(e.payload.request_id);
    if (!request) return;
    await Promise.all([
      this.postOnce(request, requestCardPost(request)),
      this.deps.push.notifyProfiles(teacherRequestPush(request, e.id)),
    ]);
  }

  async answered(e: Answered): Promise<void> {
    const request = await this.deps.repo.request(e.payload.request_id);
    if (request) await this.postOnce(request, answerCardPost(request, e.payload.accepted));
  }

  private async postOnce(request: RescheduleRequest, post: CardPost): Promise<void> {
    const type = post.card.type;
    if (await this.deps.repo.posted({ requestId: request.id, type })) return;
    const studentIds = request.askerStudentIds;
    await (studentIds.length > 0
      ? this.cards.postToStudents({ studentIds, card: post.card, body: post.body })
      : this.cards.post(post));
  }
}
