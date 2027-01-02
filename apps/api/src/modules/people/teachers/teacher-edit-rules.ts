import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { orNotFound } from '@/common/http/http';
import { StaffLoginRule } from '@/modules/people/staff';
import { TeacherFit } from './fit';
import type { TeacherEdit } from './teacher-edit-rules.types';
import { TeachersRepo } from './teachers.repo';

/** What an edit of a teacher must pass before anything is written. */
@Injectable()
export class TeacherEditRules {
  constructor(
    private readonly teachers: TeachersRepo,
    private readonly staffFiles: StaffLoginRule,
    private readonly fit: TeacherFit,
  ) {}

  async assertMayEdit(id: string, edit: TeacherEdit, user: AuthUser): Promise<void> {
    await this.assertMayRenumber(id, edit.phone_e164, user);
    await this.fit.assertTeacherGender(id, edit.gender);
  }

  /**
   * A sign-in code goes to this number and its login reads the staff file, so another number asks
   * the rule of that file, also for a teacher whose login may be deleted later (docs/83-hr.md §4).
   */
  private async assertMayRenumber(
    id: string,
    phone: TeacherEdit['phone_e164'],
    user: AuthUser,
  ): Promise<void> {
    if (phone === undefined) return;
    const stored = orNotFound(await this.teachers.get(id));
    const isAnother = phone !== stored.phone_e164;
    if (isAnother && stored.profile_id !== user.id)
      await this.staffFiles.assertMayLink(user.permissions ?? [], id);
  }
}
