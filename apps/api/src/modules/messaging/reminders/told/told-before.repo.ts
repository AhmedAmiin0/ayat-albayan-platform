import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { readChunkedAll } from '@/common/db/read-all';
import type { ToldRow } from './told-before.types';

const WENT_OUT = ['sent', 'delivered', 'read'] as const;

@Injectable()
export class ToldBeforeRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The reminders of these lessons that reached a family, the classroom links among them. */
  sent(lessonIds: readonly string[]): Promise<ToldRow[]> {
    return readChunkedAll(lessonIds, (chunk, from, to) =>
      this.db
        .from('messages')
        .select('lesson_id, guardian_id, dedup_key')
        .in('lesson_id', chunk)
        .like('dedup_key', 'lesson_reminder%')
        .not('guardian_id', 'is', null)
        .in('status', [...WENT_OUT])
        .order('id')
        .range(from, to),
    );
  }
}
