import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done } from '@/common/db/errors';

/** One person's own marks: the read mark, the chat on screen, taking new chats. */
@Injectable()
export class CrmInboxMarksRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async read(input: { profile: string; id: string; at: string }): Promise<void> {
    done(
      await this.db
        .from('conversation_reads')
        .upsert(
          { profile_id: input.profile, conversation_id: input.id, last_read_at: input.at },
          { onConflict: 'profile_id,conversation_id' },
        ),
    );
  }

  /** The heartbeat's last_seen_at too, so the badge goes once the person leaves. */
  async viewing(input: { profile: string; id: string; at: string }): Promise<void> {
    done(
      await this.db
        .from('profile_presence')
        .upsert(
          { profile_id: input.profile, viewing_id: input.id, last_seen_at: input.at },
          { onConflict: 'profile_id' },
        ),
    );
  }

  async availability(input: { profile: string; available: boolean }): Promise<void> {
    done(
      await this.db
        .from('profiles')
        .update({ inbox_available: input.available })
        .eq('id', input.profile),
    );
  }
}
