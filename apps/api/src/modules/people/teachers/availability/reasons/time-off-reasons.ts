import { Injectable } from '@nestjs/common';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { TeachersRepo } from '@/modules/people/teachers/teachers.repo';

interface DaysOff {
  teacher_id: string;
  reason: string | null;
}

const isOffice = (viewer: AuthUser): boolean =>
  viewer.role !== 'teacher' && can(viewer, 'availability.write');

/**
 * Who reads the reason typed for days off, while the leave lessons part is on (docs/81 §5.11):
 * that teacher and the office. Everybody else reads the days alone.
 */
@Injectable()
export class TimeOffReasons {
  constructor(
    private readonly gate: HrPartGate,
    private readonly teachers: TeachersRepo,
  ) {}

  async readBy<T extends DaysOff>(viewer: AuthUser, rows: readonly T[]): Promise<T[]> {
    if (isOffice(viewer) || !(await this.gate.on('leave_lessons'))) return [...rows];
    const own = viewer.role === 'teacher' ? await this.teachers.idByProfile(viewer.id) : null;
    return rows.map((row) => (row.teacher_id === own ? row : { ...row, reason: null }));
  }
}
