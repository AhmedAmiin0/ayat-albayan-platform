import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { PERSON_TAKEN_ERRORS, isUniqueViolation, maybe, pgError, rows } from '@/common/db/errors';
import { conflict } from '@/common/http/errors';
import type {
  FamilyLogin,
  GuardianRec,
  NewProfile,
  ProfileRec,
  StudentRec,
  SubjectStore,
  TeacherRec,
} from '@/modules/people/sign-in/sign-in.ports';
import type { LinkKind } from '@ab/shared';
import { isStaff } from '@/modules/people/sign-in/sign-in.roles';
import { familyByPhone } from './family-subjects.repo';
import { teacherByPhone } from './teacher-subjects.repo';

const PROFILE = 'id, role, disabled_at, phone_e164';

/** The table a lazy login's profile_id goes on (a ternary sent a teacher's link to students). */
const LINK_TABLE = {
  guardian: 'guardians',
  student: 'students',
  teacher: 'teachers',
} as const satisfies Record<LinkKind, string>;

interface ProfileRow {
  id: string;
  role: ProfileRec['role'];
  disabled_at: string | null;
  phone_e164: string | null;
}

/**
 * The phone a staff reset code may go to is the profile's own (admins and the user edit it), never the
 * teacher row's: anyone with teachers.write could point that one at their own WhatsApp (review, docs/30 §3).
 */

const toProfile = (r: ProfileRow): ProfileRec => ({
  id: r.id,
  role: r.role,
  disabled: r.disabled_at !== null,
  phone: r.phone_e164,
});

/** SubjectStore on the service-role client: who a phone, a student code or a username names. */
@Injectable()
export class SubjectsRepo implements SubjectStore {
  constructor(@Inject(DB) private readonly db: Db) {}

  async guardianByPhone(phone: string): Promise<GuardianRec | null> {
    const data = maybe(
      await this.db
        .from('guardians')
        .select('id, name, phone_e164, tz, profile_id')
        .eq('phone_e164', phone)
        .maybeSingle(),
    );
    return data
      ? {
          id: data.id,
          name: data.name,
          phone: data.phone_e164,
          tz: data.tz,
          profileId: data.profile_id,
        }
      : null;
  }

  async studentByCode(code: string): Promise<StudentRec | null> {
    const data = maybe(
      await this.db
        .from('students')
        .select('id, name, tz, profile_id, guardian:guardians!inner(phone_e164)')
        .eq('code', code)
        .maybeSingle(),
    );
    if (!data) return null;
    return {
      id: data.id,
      name: data.name,
      tz: data.tz,
      profileId: data.profile_id,
      guardianPhone: data.guardian.phone_e164,
    };
  }

  profileById(id: string): Promise<ProfileRec | null> {
    return this.oneProfile('id', id);
  }

  profileByUsername(username: string): Promise<ProfileRec | null> {
    return this.oneProfile('username', username);
  }

  profileByPhone(phone: string): Promise<ProfileRec | null> {
    return this.oneProfile('phone_e164', phone);
  }

  async staffByPhone(phone: string): Promise<ProfileRec | null> {
    const own = await this.profileByPhone(phone);
    if (own) return isStaff(own.role) ? own : null;
    const data = maybe(
      await this.db
        .from('teachers')
        .select('profile_id')
        .eq('phone_e164', phone)
        .not('profile_id', 'is', null)
        .maybeSingle(),
    );
    return data?.profile_id ? this.profileById(data.profile_id) : null;
  }

  teacherByPhone(phone: string): Promise<TeacherRec | null> {
    return teacherByPhone(this.db, phone);
  }

  familyByPhone(phone: string): Promise<FamilyLogin | null> {
    return familyByPhone(this.db, phone);
  }

  async insertProfile(row: NewProfile): Promise<void> {
    const { data: role } = await this.db
      .from('roles')
      .select('id')
      .eq('is_system', true)
      .eq('key', row.role)
      .maybeSingle();
    const { error } = await this.db.from('profiles').insert({
      id: row.id,
      role: row.role,
      role_id: role?.id ?? null,
      full_name: row.fullName,
      phone_e164: row.phone,
      tz: row.tz,
    });
    if (isUniqueViolation(error)) throw conflict('phone_belongs_to_staff');
    if (error) throw pgError(error);
  }

  async link(input: { kind: LinkKind; recordId: string; profileId: string }): Promise<boolean> {
    const res = await this.db
      .from(LINK_TABLE[input.kind])
      .update({ profile_id: input.profileId })
      .eq('id', input.recordId)
      .is('profile_id', null)
      .select('id');
    return rows(res, PERSON_TAKEN_ERRORS).length === 1;
  }

  async isLinked(profileId: string): Promise<boolean> {
    const counts = await Promise.all(
      Object.values(LINK_TABLE).map(async (table) => {
        const { count, error } = await this.db
          .from(table)
          .select('id', { count: 'exact', head: true })
          .eq('profile_id', profileId);
        if (error) throw pgError(error);
        return count ?? 0;
      }),
    );
    return counts.some((n) => n > 0);
  }

  private async oneProfile(
    column: 'id' | 'username' | 'phone_e164',
    value: string,
  ): Promise<ProfileRec | null> {
    const data = maybe(
      await this.db.from('profiles').select(PROFILE).eq(column, value).maybeSingle(),
    );
    return data ? toProfile(data) : null;
  }
}
