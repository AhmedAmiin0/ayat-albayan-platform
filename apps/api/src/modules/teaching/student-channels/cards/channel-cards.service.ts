import { channelCardSchema } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { ChannelCardsRepo } from './channel-cards.repo';
import type { CardPost } from './channel-cards.types';

/**
 * Posts a lesson flow card into the channel of every student of the lesson (docs/72 Part 7).
 * Realtime already tells the channel's readers about a new row, so no other notice is needed here.
 */
@Injectable()
export class ChannelCards {
  constructor(@Inject(ChannelCardsRepo) private readonly repo: ChannelCardsRepo) {}

  async post({ lessonId, card, body }: CardPost): Promise<number> {
    const parsed = channelCardSchema.parse(card);
    const channels = await this.repo.lessonChannelIds(lessonId);
    await this.repo.insert(
      channels.map((channelId) => ({
        channel_id: channelId,
        sender_profile_id: null,
        sender_role: 'system' as const,
        kind: 'card' as const,
        card: parsed,
        body,
      })),
    );
    return channels.length;
  }
}
