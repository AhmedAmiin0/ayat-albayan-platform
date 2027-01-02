import type { LinkKind } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { teacherError } from '@/modules/people/users/users.errors';
import { adoptTeacherPhone, teacherHoldsPhone } from './teacher-phone.repo';
import * as links from './users.links.repo';
import type { NewTeacher } from './users.store';

interface TeacherPatch {
  display_name_ar?: string;
  phone_e164?: string | null;
}

/**
 * The linking half of UserStore: the teacher / student / guardian records a login links to
 * (users.links.repo.ts holds the per-table reads), the phone owner check and a new teacher record.
 */
@Injectable()
export class UserLinksRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  phoneTaken(phone: string, exceptProfile: string) {
    return links.phoneTaken(this.db, { phone, except: exceptProfile });
  }

  teacherPhoneHeld(phone: string) {
    return teacherHoldsPhone(this.db, phone);
  }

  linkTarget(kind: LinkKind, id: string) {
    return links.linkTarget(this.db, kind, id);
  }

  link(kind: LinkKind, id: string, profileId: string) {
    return links.link(this.db, { kind, id, profileId });
  }

  candidates(kind: LinkKind, q: string | undefined) {
    return links.candidates(this.db, kind, q);
  }

  syncTeacher(profileId: string, patch: TeacherPatch) {
    return links.syncTeacher(this.db, { profileId, patch });
  }

  adoptTeacherPhone(teacherId: string, profileId: string) {
    return adoptTeacherPhone(this.db, { teacherId, profileId });
  }

  async createTeacher(row: NewTeacher): Promise<string> {
    const { data, error } = await this.db
      .from('teachers')
      .insert({ ...row, status: 'active' })
      .select('id')
      .single();
    if (error) throw teacherError(error);
    return data.id;
  }
}
