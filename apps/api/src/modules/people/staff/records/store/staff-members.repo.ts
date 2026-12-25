import { staffImportSkipSchema, type StaffImportSkip } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe, one, rows } from '@/common/db/errors';
import { MEMBER_DELETE_ERRORS, MEMBER_ERRORS } from './staff-write.errors';
import type {
  StaffEndChange,
  StaffLink,
  StaffMemberChange,
  StaffMemberInsert,
  StaffVersion,
} from './store.types';

const linkProblem = staffImportSkipSchema.nullable();

/** Writes of staff_members; the database refuses a person twice and a circle of leaders. */
@Injectable()
export class StaffMembersRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Why these two are not one person of the academy, or null. */
  async linkProblem(link: StaffLink): Promise<StaffImportSkip | null> {
    const args = { p_teacher: link.teacher_id, p_login: link.profile_id };
    return linkProblem.parse(maybe(await this.db.rpc('staff_link_problem', args)));
  }

  async insert(row: StaffMemberInsert, actorId: string): Promise<string> {
    const res = await this.db
      .from('staff_members')
      .insert({ ...row, created_by: actorId })
      .select('id')
      .single();
    return one(res, MEMBER_ERRORS).id;
  }

  /** False when somebody else saved first, or the row is gone. */
  async update({ id, version, patch }: StaffMemberChange): Promise<boolean> {
    const res = await this.db
      .from('staff_members')
      .update({ ...patch, version: version + 1 })
      .eq('id', id)
      .eq('version', version)
      .select('id');
    return rows(res, MEMBER_ERRORS).length > 0;
  }

  async remove(id: string): Promise<void> {
    done(await this.db.from('staff_members').delete().eq('id', id), MEMBER_DELETE_ERRORS);
  }

  /** Also closes the contract that runs over the day; false when somebody else saved first. */
  async end({ id, version, day, kind }: StaffEndChange): Promise<boolean> {
    const args = { p_member: id, p_version: version, p_day: day, p_kind: kind };
    return maybe(await this.db.rpc('staff_end_work', args), MEMBER_ERRORS);
  }

  /** Gives that contract its own last day back; false when no such end is written any more. */
  async undoEnd({ id, version }: StaffVersion): Promise<boolean> {
    return maybe(await this.db.rpc('staff_undo_end', { p_member: id, p_version: version }));
  }
}
