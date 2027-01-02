import {
  DEPARTMENT_FACES_MAX,
  departmentRefSchema,
  type AcademyClock,
  type DepartmentRef,
  type StaffDepartmentCreate,
  type StaffDepartmentPatch,
} from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, one, rows } from '@/common/db/errors';
import { parseStoredJson } from '@/common/db/stored-json';
import { staffDepartmentRowsSchema, type StaffDepartmentRows } from './rows';
import { DEPARTMENT_ERRORS } from './staff-write.errors';

const LED_MAX = 100;
const refs = z.array(departmentRefSchema);

@Injectable()
export class StaffDepartmentsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Every department by position with who still works in it, from one moment. */
  async all({ now, tz }: AcademyClock): Promise<StaffDepartmentRows> {
    const args = { p_now: now.toISOString(), p_tz: tz, p_faces: DEPARTMENT_FACES_MAX };
    const at = { table: 'staff_departments_read', column: 'departments' };
    const read = maybe(await this.db.rpc('staff_departments_read', args));
    return parseStoredJson(staffDepartmentRowsSchema, read, at);
  }

  /** The switched-off ones too: their people still answer to the leader (staff_leader_of). */
  async ledBy(memberId: string): Promise<DepartmentRef[]> {
    const res = await this.db
      .from('staff_departments')
      .select('id, name')
      .eq('leader_id', memberId)
      .order('position')
      .limit(LED_MAX);
    return refs.parse(rows(res));
  }

  /** The new one stands after the last. */
  async insert(department: StaffDepartmentCreate, actorId: string): Promise<string> {
    const last = await this.db
      .from('staff_departments')
      .select('position')
      .order('position', { ascending: false })
      .limit(1)
      .maybeSingle();
    const position = (maybe(last, DEPARTMENT_ERRORS)?.position ?? -1) + 1;
    const res = await this.db
      .from('staff_departments')
      .insert({ ...department, position, created_by: actorId })
      .select('id')
      .single();
    return one(res, DEPARTMENT_ERRORS).id;
  }

  /** false when there is no such department. */
  async update(id: string, patch: StaffDepartmentPatch): Promise<boolean> {
    const res = await this.db
      .from('staff_departments')
      .update(patch)
      .eq('id', id)
      .select('id')
      .maybeSingle();
    return maybe(res, DEPARTMENT_ERRORS) !== null;
  }
}
