import { OPEN_LESSON_STATUSES } from '@ab/schedule';
import { CURRENT_STUDENT_STATUSES, type StaffOpenItem } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import type { PostgrestError } from '@supabase/supabase-js';
import { DB, type Db } from '@/common/db/db.module';
import { done } from '@/common/db/errors';
import type { StaffLink } from './store.types';

type Leaving = StaffLink & { id: string };
type Count = (leaving: Leaving, now: string) => Promise<number>;
type Counted = PromiseLike<{ count: number | null; error: PostgrestError | null }>;

const HEAD = { count: 'exact', head: true } as const;
const UNPAID = ['earned', 'partially_paid'] as const;

async function counted(query: Counted): Promise<number> {
  const res = await query;
  done(res);
  return res.count ?? 0;
}

/** Nothing is open of a teacher or a login the person does not have. */
const of = (id: string | null, query: (id: string) => Counted): Promise<number> =>
  id === null ? Promise.resolve(0) : counted(query(id));

/** What is still open of somebody who leaves, one number an item (docs/81-hr.md §6). */
@Injectable()
export class StaffOpenWorkRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  count(item: StaffOpenItem, leaving: Leaving, now: Date): Promise<number> {
    return this.counts[item](leaving, now.toISOString());
  }

  private readonly counts: Readonly<Record<StaffOpenItem, Count>> = {
    students: ({ teacher_id }) =>
      of(teacher_id, (id) =>
        this.db
          .from('students')
          .select('id', HEAD)
          .eq('teacher_id', id)
          .in('status', [...CURRENT_STUDENT_STATUSES]),
      ),
    lessons: ({ teacher_id }, now) =>
      of(teacher_id, (id) =>
        this.db
          .from('lessons')
          .select('id', HEAD)
          .eq('teacher_id', id)
          .in('status', [...OPEN_LESSON_STATUSES])
          .gte('starts_at', now),
      ),
    login: ({ profile_id }) =>
      of(profile_id, (id) =>
        this.db.from('profiles').select('id', HEAD).eq('id', id).is('disabled_at', null),
      ),
    papers: ({ id }) =>
      counted(
        this.db
          .from('staff_papers')
          .select('id', HEAD)
          .eq('member_id', id)
          .is('deleted_at', null)
          .is('replaced_by', null),
      ),
    leave: ({ teacher_id }, now) =>
      of(teacher_id, (id) =>
        this.db.from('teacher_time_off').select('id', HEAD).eq('teacher_id', id).gt('ends_at', now),
      ),
    pay: async (leaving) => {
      const [lessons, months] = await Promise.all([
        this.earnings(leaving),
        this.statements(leaving),
      ]);
      return lessons + months;
    },
  };

  /** The ledger of the balance page: a statement is made later, so it cannot say what is owed. */
  private earnings({ teacher_id }: Leaving): Promise<number> {
    return of(teacher_id, (id) =>
      this.db
        .from('v_teacher_countable_earnings')
        .select('id', HEAD)
        .eq('teacher_id', id)
        .in('status', [...UNPAID])
        .gt('amount', 0),
    );
  }

  private statements({ profile_id }: Leaving): Promise<number> {
    return of(profile_id, (id) =>
      this.db
        .from('assistant_statements')
        .select('id', HEAD)
        .eq('assistant_id', id)
        .neq('status', 'paid'),
    );
  }
}
