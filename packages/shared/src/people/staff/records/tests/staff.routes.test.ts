import { describe, expect, it } from 'vitest';
import { staffContractRoutes, staffDepartmentRoutes, staffEndingRoutes, staffRoutes } from '..';

const lines = (routes: object) =>
  Object.values(routes).map((r) => `${r.method} ${r.path} ${(r.permissions ?? ['-']).join('|')}`);

describe('the staff file routes (docs/81-hr-plan, wave 1 routes)', () => {
  it('reads with staff.read and writes with staff.write', () => {
    expect(lines(staffRoutes)).toEqual([
      'GET /hr/staff staff.read',
      'GET /hr/staff/:id staff.read',
      'POST /hr/staff staff.write',
      'PATCH /hr/staff/:id staff.write',
      'GET /hr/staff/candidates staff.write',
      'POST /hr/staff/import staff.write',
      'GET /hr/me -',
    ]);
    expect(lines(staffContractRoutes)).toEqual([
      'POST /hr/staff/:id/contracts staff.write',
      'PATCH /hr/staff/:id/contracts/:contractId staff.write',
    ]);
  });

  it('keeps departments and the end of work in the same rights', () => {
    expect(lines(staffDepartmentRoutes)).toEqual([
      'GET /hr/departments staff.read',
      'POST /hr/departments staff.write',
      'PATCH /hr/departments/:id staff.write',
    ]);
    expect(lines(staffEndingRoutes)).toEqual([
      'GET /hr/staff/:id/ending staff.write',
      'POST /hr/staff/:id/end staff.write',
      'DELETE /hr/staff/:id/end staff.write',
    ]);
  });
});
