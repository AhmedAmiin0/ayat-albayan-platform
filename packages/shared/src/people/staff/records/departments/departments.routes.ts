import { defineRoute, id } from '@ab/core';
import { z } from 'zod';
import {
  staffDepartmentCreateSchema,
  staffDepartmentPatchSchema,
  staffDepartmentSchema,
  staffDepartmentsSchema,
} from './departments.schemas';

const tags = ['staff'] as const;
const write = { permissions: ['staff.write'], tags } as const;

export const staffDepartmentRoutes = {
  /** Every department by position, the switched-off ones with their flag. */
  list: defineRoute({
    method: 'GET',
    path: '/hr/departments',
    response: staffDepartmentsSchema,
    permissions: ['staff.read', 'settings.read'],
    tags,
  }),
  create: defineRoute({
    method: 'POST',
    path: '/hr/departments',
    body: staffDepartmentCreateSchema,
    response: staffDepartmentSchema,
    ...write,
  }),
  patch: defineRoute({
    method: 'PATCH',
    path: '/hr/departments/:id',
    params: z.object({ id: id() }),
    body: staffDepartmentPatchSchema,
    response: staffDepartmentSchema,
    ...write,
  }),
};
