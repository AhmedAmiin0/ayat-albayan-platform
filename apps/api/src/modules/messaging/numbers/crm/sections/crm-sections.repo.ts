import { conversationChannelSchema, type ConversationChannel } from '@ab/catalog';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';

const channelRows = z.array(z.object({ channel: conversationChannelSchema }));

/** wa_numbers as channel accounts (migration 20261222000100): a few rows, never secrets. */
@Injectable()
export class CrmSectionsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The channels that have an enabled account (wa_numbers_channel_enabled_idx). */
  async connected(): Promise<ConversationChannel[]> {
    const found = rows(
      await this.db
        .from('wa_numbers')
        .select('channel')
        .eq('enabled', true)
        .in('channel', ['instagram', 'messenger'])
        .limit(50),
    );
    return [...new Set(channelRows.parse(found).map((r) => r.channel))];
  }
}
