import { defineRoute, id } from '@ab/core';
import { z } from 'zod';
import {
  staffContractCreateSchema,
  staffContractPatchSchema,
  staffContractSchema,
} from './contracts.schemas';

const access = { permissions: ['staff.write'], tags: ['staff'] } as const;

/** A person's contracts; they are read with the file (GET /hr/staff/:id). */
export const staffContractRoutes = {
  add: defineRoute({
    method: 'POST',
    path: '/hr/staff/:id/contracts',
    params: z.object({ id: id() }),
    body: staffContractCreateSchema,
    response: staffContractSchema,
    ...access,
  }),
  patch: defineRoute({
    method: 'PATCH',
    path: '/hr/staff/:id/contracts/:contractId',
    params: z.object({ id: id(), contractId: id() }),
    body: staffContractPatchSchema,
    response: staffContractSchema,
    ...access,
  }),
};
