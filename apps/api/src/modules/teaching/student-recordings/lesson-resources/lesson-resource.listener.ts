import { lessonResourceKindSchema, type EventOf } from '@ab/shared';
import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events';
import { ar } from '@/common/infra/i18n/server-text';
import { ChannelCards } from '@/modules/teaching/student-channels';
import { LessonResourcesRepo } from './lesson-resources.repo';

type Added = EventOf<'lesson_resource.added'>;

/**
 * lesson_resource.added → the lesson_resource card in each student's chat. Idempotent: the row's
 * card claim lets one delivery post; a failed post gives the claim back so the retry posts it. A
 * resource deleted before delivery posts nothing.
 */
@Injectable()
export class LessonResourceListener implements OnModuleInit {
  constructor(
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(LessonResourcesRepo) private readonly repo: LessonResourcesRepo,
    @Inject(ChannelCards) private readonly cards: ChannelCards,
  ) {}

  onModuleInit(): void {
    this.listeners.register({ 'lesson_resource.added': (event) => this.added(event) });
  }

  async added(event: Added): Promise<void> {
    const { resource_id: id, lesson_id: lessonId } = event.payload;
    const row = await this.repo.byId(id);
    if (row?.deleted_at !== null) return;
    const claimed = await this.repo.claimCard({ id, at: event.occurred_at });
    if (!claimed) return;
    const kind = lessonResourceKindSchema.parse(row.kind);
    const card = { type: 'lesson_resource' as const, resource_id: id, lesson_id: lessonId, kind };
    // The plain text for an app that cannot draw cards: no title, name or phone.
    const body = ar.lessonResources.cardBody;
    await this.cards.post({ lessonId, card, body }).catch(async (e: unknown) => {
      await this.repo.releaseCard(id);
      throw e;
    });
  }
}
