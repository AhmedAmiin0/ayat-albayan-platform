import { NOT_SUBSCRIBED_STATUSES } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { familyOfPhone } from '@/common/db/family-of-phone';
import { orFilterTerm } from '@/common/db/or-filter';
import { studentNameOrCodeFilter } from '@/modules/people/students/students.mapper';
import { maybe, pgError, rows } from '@/common/db/errors';

/** Who may be invited as staff (base roles; never a guardian or a student login). */
const STAFF_ROLES = ['admin', 'teacher', 'assistant', 'sales'] as const;
const PICK_LIMIT = 20;
/** Not yet subscribed (new, trial, pending_subscription) as a PostgREST in-list. */
const NOT_SUBSCRIBED = `(${NOT_SUBSCRIBED_STATUSES.join(',')})`;

/**
 * The students a login may already see, so may invite (R-MEET-02): admin and sales every student
 * (sales: the /sales/students/all scope), a teacher their own subscribed ones, never new / trial /
 * pending_subscription (like teacher_thread_phones: sales manages a family
 * not subscribed yet), an assistant the ones assigned to them.
 */
export type StudentScope = { kind: 'all' } | { kind: 'ids'; ids: readonly string[] };

interface StaffPick {
  id: string;
  full_name: string;
  role: string;
  tz: string;
}

interface StudentPick {
  id: string;
  name: string;
  code: string | null;
  guardian: { id: string; name: string; phone_e164: string; tz: string } | null;
}

/** Invitees as the teachers table knows them: a login picked from the staff, or a typed number. */
interface InviteeKeys {
  profileIds: readonly string[];
  phones: readonly string[];
}

const STUDENT_COLUMNS = 'id, name, code, guardian:guardians(id, name, phone_e164, tz)';

/**
 * Reads behind the invitee picker and the invitee resolution (service role; the services guard).
 */
@Injectable()
export class MeetingInviteeRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Enabled staff profiles, by id (resolution) or by name (picker). */
  async staff(input: { ids?: readonly string[]; q?: string }): Promise<StaffPick[]> {
    let query = this.db.from('profiles').select('id, full_name, role, tz').in('role', [...STAFF_ROLES]).is('disabled_at', null);
    if (input.ids) query = query.in('id', [...input.ids]);
    const name = input.q ? orFilterTerm(input.q) : '';
    if (name) query = query.ilike('full_name', `%${name}%`);
    const { data, error } = await query.order('full_name').limit(input.ids ? input.ids.length : PICK_LIMIT);
    if (error) throw pgError(error);
    return data;
  }

  /** Students in the scope, by id (resolution, with the guardian) or by name / code (picker). */
  async students(input: { scope: StudentScope; ids?: readonly string[]; q?: string }): Promise<StudentPick[]> {
    let query = this.db.from('students').select(STUDENT_COLUMNS);
    if (input.scope.kind === 'ids') query = query.in('id', [...input.scope.ids]);
    if (input.ids) query = query.in('id', [...input.ids]);
    const filter = input.q ? studentNameOrCodeFilter(input.q) : null;
    if (filter) query = query.or(filter);
    const { data, error } = await query.order('name').limit(input.ids ? input.ids.length : PICK_LIMIT);
    if (error) throw pgError(error);
    return data;
  }

  /**
   * A teacher's own subscribed students' ids, never the not-subscribed ones (students.teacher_id →
   * teachers.profile_id; migration 20261015000441).
   */
  async teacherStudentIds(profileId: string): Promise<string[]> {
    const { data: teacher, error } = await this.db.from('teachers').select('id').eq('profile_id', profileId).maybeSingle();
    if (error) throw pgError(error);
    if (!teacher) return [];
    const { data, error: e2 } = await this.db.from('students').select('id').eq('teacher_id', teacher.id).not('status', 'in', NOT_SUBSCRIBED);
    if (e2) throw pgError(e2);
    return data.map((r) => r.id);
  }

  /** The students an assistant is assigned to (student_assistants). */
  async assistantStudentIds(profileId: string): Promise<string[]> {
    const data = rows(await this.db.from('student_assistants').select('student_id').eq('profile_id', profileId));
    return data.map((r) => r.student_id);
  }

  /**
   * A family known by this number, main or second (their name and tz for a typed number), or null.
   */
  async guardianByPhone(phone: string): Promise<{ id: string; name: string; tz: string } | null> {
    const family = await familyOfPhone(this.db, phone);
    return family && { id: family.id, name: family.name, tz: family.tz };
  }

  /**
   * Who of these is an active teacher with an enabled teacher login, in one read: picked from the
   * staff by profile, or the one a typed number is on record for. Both are unique to one teacher.
   */
  async teachersAmong(asked: InviteeKeys): Promise<ReadonlySet<string>> {
    const either = Object.entries({ profile_id: asked.profileIds, phone_e164: asked.phones })
      .filter(([, keys]) => keys.length > 0)
      .map(([column, keys]) => `${column}.in.(${keys.join(',')})`);
    if (either.length === 0) return new Set();
    const found = rows(await this.db
      .from('teachers')
      .select('profile_id, phone_e164, login:profiles!teachers_profile_id_fkey!inner(role)')
      .or(either.join(','))
      .eq('status', 'active')
      .eq('login.role', 'teacher')
      .is('login.disabled_at', null)
      .limit(asked.profileIds.length + asked.phones.length));
    return new Set(found.flatMap((t) => [t.profile_id, t.phone_e164]).filter((k) => k !== null));
  }

  /** The creator's tz: the time of an invitation to an unknown number reads in it. */
  async profileTz(profileId: string): Promise<string | null> {
    const data = maybe(await this.db.from('profiles').select('tz').eq('id', profileId).maybeSingle());
    return data?.tz ?? null;
  }
}
