import { defineRoute, id } from '@ab/core';
import { z } from 'zod';
import { staffFileSchema } from '../file';
import { staffEndingSchema, staffEndSchema, staffEndUndoQuerySchema } from './ending.schemas';

const params = z.object({ id: id() });
const access = { permissions: ['staff.write'], tags: ['staff'] } as const;

/** The end of somebody's work (docs/81 §6). */
export const staffEndingRoutes = {
  open: defineRoute({
    method: 'GET',
    path: '/hr/staff/:id/ending',
    params,
    response: staffEndingSchema,
    ...access,
  }),
  end: defineRoute({
    method: 'POST',
    path: '/hr/staff/:id/end',
    params,
    body: staffEndSchema,
    response: staffFileSchema,
    ...access,
  }),
  /** Takes the end back: the person works again. */
  undo: defineRoute({
    method: 'DELETE',
    path: '/hr/staff/:id/end',
    params,
    query: staffEndUndoQuerySchema,
    response: staffFileSchema,
    ...access,
  }),
};
