import type {
  StaffDepartment,
  StaffDepartmentCreate,
  StaffDepartmentPatch,
  StaffDepartments,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { StaffClock, StaffJournal } from '@/modules/people/staff/records/access';
import { StaffFaces } from '@/modules/people/staff/records/shown';
import { StaffDepartmentsRepo } from '@/modules/people/staff/records/store';

const ENTITY = 'staff_departments';

/** The departments of the settings page; one in use is switched off, never deleted. */
@Injectable()
export class StaffDepartmentsService {
  constructor(
    private readonly departments: StaffDepartmentsRepo,
    private readonly faces: StaffFaces,
    private readonly clock: StaffClock,
    private readonly journal: StaffJournal,
  ) {}

  async list(): Promise<StaffDepartments> {
    const { items, without } = await this.departments.all(await this.clock.read());
    const people = await this.faces.named(items.flatMap((row) => [row.leader_id, ...row.face_ids]));
    const shown = items.map(({ leader_id, face_ids, ...row }) => ({
      ...row,
      leader: people.get(leader_id ?? '') ?? null,
      faces: face_ids.flatMap((id) => people.get(id) ?? []),
    }));
    return { items: shown, without };
  }

  async create(body: StaffDepartmentCreate, actorId: string): Promise<StaffDepartment> {
    const entityId = await this.departments.insert(body, actorId);
    const line = { actorId, entityId, entity: ENTITY, fields: body } as const;
    await this.journal.write({ ...line, action: 'department_create' });
    return this.one(entityId);
  }

  async patch(
    entityId: string,
    body: StaffDepartmentPatch,
    actorId: string,
  ): Promise<StaffDepartment> {
    const found = await this.departments.update(entityId, body);
    if (!found) throw notFound('department_not_found');
    const line = { actorId, entityId, entity: ENTITY, fields: body } as const;
    await this.journal.write({ ...line, action: 'department_update' });
    return this.one(entityId);
  }

  private async one(id: string): Promise<StaffDepartment> {
    const { items } = await this.list();
    const department = items.find((row) => row.id === id);
    if (department === undefined) throw notFound('department_not_found');
    return department;
  }
}
