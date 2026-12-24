import { describe, expect, it } from 'vitest';
import { routeLines } from '../../../../testing';
import { staffContractRoutes, staffDepartmentRoutes, staffEndingRoutes, staffRoutes } from '..';

describe('the staff file routes (docs/81-hr-plan, wave 1 routes)', () => {
  it('reads with staff.read or staff.papers and writes with staff.write', () => {
    expect(routeLines(staffRoutes)).toEqual([
      'GET /hr/staff staff.read|staff.papers',
      'GET /hr/staff/:id staff.read|staff.papers',
      'POST /hr/staff staff.write',
      'PATCH /hr/staff/:id staff.write',
      'DELETE /hr/staff/:id staff.write',
      'GET /hr/staff/candidates staff.write',
      'POST /hr/staff/import staff.write',
      'GET /hr/me -',
    ]);
    expect(routeLines(staffContractRoutes)).toEqual([
      'POST /hr/staff/:id/contracts staff.write',
      'PATCH /hr/staff/:id/contracts/:contractId staff.write',
    ]);
  });

  it('keeps departments and the end of work in the same rights', () => {
    expect(routeLines(staffDepartmentRoutes)).toEqual([
      'GET /hr/departments staff.read|settings.read',
      'POST /hr/departments staff.write',
      'PATCH /hr/departments/:id staff.write',
    ]);
    expect(routeLines(staffEndingRoutes)).toEqual([
      'GET /hr/staff/:id/ending staff.write',
      'POST /hr/staff/:id/end staff.write',
      'DELETE /hr/staff/:id/end staff.write',
    ]);
  });
});
