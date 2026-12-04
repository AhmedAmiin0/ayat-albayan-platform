import { CURRENT_STUDENT_STATUSES } from '@ab/shared';
import type { PostgrestError } from '@supabase/supabase-js';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { OwnNumbers } from '@/modules/messaging/numbers';
import { readAll } from '@/common/db/read-all';
import { pgError, rows } from '@/common/db/errors';
import type { UtcRange as Window } from '@ab/time';

interface CountResult {
  count: number | null;
  error: PostgrestError | null;
}

async function counted(q: PromiseLike<CountResult>): Promise<number> {
  const { count, error } = await q;
  if (error) throw pgError(error);
  return count ?? 0;
}

/**
 * Status counts behind the dashboard (R-RPT-01, issue F3): every number is a status, read here.
 * Students flagged as test records are never counted (docs/65 DATA-6).
 */
@Injectable()
export class DashboardRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    /** The academy's own numbers: their lead is never counted. */
    @Optional() private readonly own?: OwnNumbers,
  ) {}

  /** Leads created in the window: current status and source; never our own numbers' lead. */
  async leads(w: Window) {
    const own = this.own ? await this.own.notIn() : null;
    return readAll((from, to) => {
      let query = this.db
        .from('leads')
        .select('id, status, source')
        .gte('created_at', w.from.toISOString())
        .lt('created_at', w.to.toISOString());
      if (own) query = query.not('phone_e164', 'in', own);
      return query.order('created_at').order('id').range(from, to);
    });
  }

  /** Lessons starting in the window, every status. */
  lessons(w: Window) {
    return readAll((from, to) =>
      this.db
        .from('lessons')
        .select('id, status, teacher_id')
        .gte('starts_at', w.from.toISOString())
        .lt('starts_at', w.to.toISOString())
        .order('starts_at')
        .order('id')
        .range(from, to),
    );
  }

  /** Status active only; pending_renewal and expired are not counted. */
  activeStudents(): Promise<number> {
    return counted(
      this.db
        .from('students')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'active')
        .eq('is_test', false),
    );
  }

  /** A test student's package stays out of the totals (docs/65 DATA-6). */
  unpaidSubscriptions(): Promise<number> {
    return counted(
      this.db
        .from('subscriptions')
        .select('id, student:students!inner(is_test)', { count: 'exact', head: true })
        .eq('status', 'unpaid')
        .eq('student.is_test', false),
    );
  }

  openTasks(): Promise<number> {
    return counted(
      this.db.from('admin_tasks').select('id', { count: 'exact', head: true }).is('done_at', null),
    );
  }

  /** Active teachers, by name. */
  async teachers() {
    const data = rows(
      await this.db
        .from('teachers')
        .select('id, display_name_ar, max_students')
        .eq('status', 'active')
        .order('display_name_ar'),
    );
    return data;
  }

  /** Students on a teacher's load: assigned (teacher_id) and current (CURRENT_STUDENT_STATUSES). */
  loadStudents() {
    return readAll((from, to) =>
      this.db
        .from('students')
        .select('id, teacher_id')
        .in('status', [...CURRENT_STUDENT_STATUSES])
        .not('teacher_id', 'is', null)
        .eq('is_test', false)
        .order('id')
        .range(from, to),
    );
  }
}
