import type { Permission } from '@ab/catalog';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';

const DECIDES: Permission = 'lessons.write';

@Injectable()
export class DaysOffBellRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** How many lessons of this leave wait for a decision, as its page counts them. */
  async waiting(timeOffId: string): Promise<number> {
    const res = await this.db.rpc('leaves_with_open_lessons', { p_time_off: timeOffId });
    return rows(res)[0]?.lesson_ids.length ?? 0;
  }

  /** The logins that may decide about a lesson. */
  async office(): Promise<string[]> {
    return maybe(await this.db.rpc('profiles_holding', { p_key: DECIDES }));
  }

  async nameOf(teacherId: string): Promise<string> {
    const found = this.db.from('teachers').select('display_name_ar').eq('id', teacherId);
    return maybe(await found.maybeSingle())?.display_name_ar ?? '';
  }
}
