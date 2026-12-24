import { defineRoute, id } from '@ab/core';
import { z } from 'zod';
import { signedUploadSchema } from '../../../../reports';
import {
  staffPaperCreateSchema,
  staffPaperOpenSchema,
  staffPaperSchema,
  staffPapersSchema,
  staffPaperUploadSchema,
} from './staff-papers.schemas';

const tags = ['staff'] as const;

/** The signed-in person's own papers: no right needed, 404 without a staff row of their own. */
export const myPaperRoutes = {
  list: defineRoute({
    method: 'GET',
    path: '/hr/me/papers',
    response: staffPapersSchema,
    tags,
  }),
  uploadUrl: defineRoute({
    method: 'POST',
    path: '/hr/me/papers/upload-url',
    body: staffPaperUploadSchema,
    response: signedUploadSchema,
    tags,
  }),
  add: defineRoute({
    method: 'POST',
    path: '/hr/me/papers',
    body: staffPaperCreateSchema,
    response: staffPaperSchema,
    tags,
  }),
  open: defineRoute({
    method: 'POST',
    path: '/hr/me/papers/:paperId/open',
    params: z.object({ paperId: id() }),
    response: staffPaperOpenSchema,
    tags,
  }),
};
