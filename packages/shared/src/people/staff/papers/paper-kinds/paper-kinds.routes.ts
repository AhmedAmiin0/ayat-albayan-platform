import { defineRoute, id } from '@ab/core';
import { z } from 'zod';
import {
  staffPaperKindCreateSchema,
  staffPaperKindPatchSchema,
  staffPaperKindSchema,
  staffPaperKindsSchema,
} from './paper-kinds.schemas';

const tags = ['staff'] as const;
const admin = { permissions: ['settings.write'], tags } as const;

/** The kinds of paper the academy asks for (docs/81 §2); 404 while the staff file is off. */
export const staffPaperKindRoutes = {
  /** Every kind by position, the switched-off ones with their flag. */
  list: defineRoute({
    method: 'GET',
    path: '/hr/paper-kinds',
    response: staffPaperKindsSchema,
    permissions: ['staff.read', 'staff.papers', 'settings.read'],
    tags,
  }),
  create: defineRoute({
    method: 'POST',
    path: '/hr/paper-kinds',
    body: staffPaperKindCreateSchema,
    response: staffPaperKindSchema,
    ...admin,
  }),
  patch: defineRoute({
    method: 'PATCH',
    path: '/hr/paper-kinds/:id',
    params: z.object({ id: id() }),
    body: staffPaperKindPatchSchema,
    response: staffPaperKindSchema,
    ...admin,
  }),
};
