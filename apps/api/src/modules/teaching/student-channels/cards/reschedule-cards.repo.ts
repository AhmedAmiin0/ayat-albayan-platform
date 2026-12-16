import type { ChannelCardType } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, pgError } from '@/common/db/errors';
import type { RequestTimes } from './reschedule-cards.types';

const REQUEST_COLUMNS =
  'id, lesson_id, proposed_starts_at, lesson:lessons!lesson_proposals_lesson_id_fkey(starts_at), moved:lessons!lesson_proposals_new_lesson_id_fkey(starts_at)';

interface PostedCard {
  requestId: string;
  type: ChannelCardType;
}

/** The family request and its lessons' starts, and the cards already posted (service role). */
@Injectable()
export class RescheduleCardsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** null when the request is gone (its lesson was deleted). */
  async request(id: string): Promise<RequestTimes | null> {
    const row = maybe(
      await this.db.from('lesson_proposals').select(REQUEST_COLUMNS).eq('id', id).maybeSingle(),
    );
    if (!row) return null;
    return {
      id: row.id,
      lessonId: row.lesson_id,
      proposedStartsAt: row.proposed_starts_at,
      lessonStartsAt: row.lesson.starts_at,
      movedStartsAt: row.moved?.starts_at ?? null,
    };
  }

  /** Whether a card of this type for this request is already in a channel (index 220). */
  async posted({ requestId, type }: PostedCard): Promise<boolean> {
    const { data, error } = await this.db
      .from('channel_messages')
      .select('id')
      .eq('kind', 'card')
      .eq('card->>request_id', requestId)
      .eq('card->>type', type)
      .limit(1);
    if (error) throw pgError(error);
    return data.length > 0;
  }
}
