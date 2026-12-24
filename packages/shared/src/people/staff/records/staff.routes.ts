import { defineRoute, id } from '@ab/core';
import { z } from 'zod';
import { staffCreateSchema, staffFileSchema, staffPatchSchema } from './file';
import {
  staffCandidatesSchema,
  staffImportResultSchema,
  staffImportSchema,
  staffListQuerySchema,
  staffPageSchema,
} from './people';
import { staffMeSchema } from './staff-me.schemas';

const params = z.object({ id: id() });
const tags = ['staff'] as const;
/** Either right opens the list and a file; the answer leaves out what the other one shows. */
const read = { permissions: ['staff.read', 'staff.papers'], tags } as const;
const write = { permissions: ['staff.write'], tags } as const;

/** The staff file (docs/81 §6): 404 hr_part_off while the part is off, 404 for a foreign id. */
export const staffRoutes = {
  list: defineRoute({
    method: 'GET',
    path: '/hr/staff',
    query: staffListQuerySchema,
    response: staffPageSchema,
    ...read,
  }),
  one: defineRoute({
    method: 'GET',
    path: '/hr/staff/:id',
    params,
    response: staffFileSchema,
    ...read,
  }),
  create: defineRoute({
    method: 'POST',
    path: '/hr/staff',
    body: staffCreateSchema,
    response: staffFileSchema,
    ...write,
  }),
  patch: defineRoute({
    method: 'PATCH',
    path: '/hr/staff/:id',
    params,
    body: staffPatchSchema,
    response: staffFileSchema,
    ...write,
  }),
  /** Only a row with no contract, paper or opening, entered by mistake: else 409 not_empty. */
  remove: defineRoute({
    method: 'DELETE',
    path: '/hr/staff/:id',
    params,
    response: 'empty',
    ...write,
  }),
  /** The teachers and staff logins not entered yet. */
  candidates: defineRoute({
    method: 'GET',
    path: '/hr/staff/candidates',
    response: staffCandidatesSchema,
    ...write,
  }),
  import: defineRoute({
    method: 'POST',
    path: '/hr/staff/import',
    body: staffImportSchema,
    response: staffImportResultSchema,
    ...write,
  }),
  /** Any signed-in person with a staff row of their own; 404 for anyone else. */
  me: defineRoute({ method: 'GET', path: '/hr/me', response: staffMeSchema, tags }),
};
