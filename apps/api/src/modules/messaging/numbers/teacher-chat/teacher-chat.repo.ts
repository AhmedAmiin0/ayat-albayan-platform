import { WA_LINES } from '@ab/catalog';
import type { TeacherChatNumber } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type { PickerNumber } from './teacher-chat.types';

/** public.wa_numbers for the teacher chat picker (docs/71 Part 2): a few rows, never secrets. */
@Injectable()
export class TeacherChatRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Enabled numbers on a messaging line (never the calls number), by line then age. */
  async enabled(): Promise<TeacherChatNumber[]> {
    return rows(
      await this.db
        .from('wa_numbers')
        .select('id, label, purpose')
        .eq('enabled', true)
        .in('purpose', [...WA_LINES])
        .order('purpose')
        .order('created_at'),
    );
  }

  async number(id: string): Promise<PickerNumber | null> {
    return maybe(
      await this.db
        .from('wa_numbers')
        .select('id, label, purpose, enabled')
        .eq('id', id)
        .maybeSingle(),
    );
  }
}
