import { defineRoute, id } from '@ab/core';
import { z } from 'zod';
import { signedUploadSchema } from '../../../../reports';
import {
  paperSeenSchema,
  staffPaperAcceptSchema,
  staffPaperCreateSchema,
  staffPaperOpenSchema,
  staffPaperSchema,
  staffPapersSchema,
  staffPaperUploadSchema,
} from './staff-papers.schemas';

const byMember = z.object({ id: id() });
const byPaper = z.object({ id: id(), paperId: id() });
const access = { permissions: ['staff.papers'], tags: ['staff'] } as const;

/** Somebody's papers (docs/81 §6); a foreign id is 404. */
export const staffPaperRoutes = {
  list: defineRoute({
    method: 'GET',
    path: '/hr/staff/:id/papers',
    params: byMember,
    response: staffPapersSchema,
    ...access,
  }),
  uploadUrl: defineRoute({
    method: 'POST',
    path: '/hr/staff/:id/papers/upload-url',
    params: byMember,
    body: staffPaperUploadSchema,
    response: signedUploadSchema,
    ...access,
  }),
  add: defineRoute({
    method: 'POST',
    path: '/hr/staff/:id/papers',
    params: byMember,
    body: staffPaperCreateSchema,
    response: staffPaperSchema,
    ...access,
  }),
  /** Takes over a paper the person sent; 409 paper_not_waiting, paper_file_gone. */
  accept: defineRoute({
    method: 'POST',
    path: '/hr/staff/:id/papers/:paperId/accept',
    params: byPaper,
    body: staffPaperAcceptSchema,
    response: staffPaperSchema,
    ...access,
  }),
  /** 409 paper_not_waiting when it was accepted since the page showed it as waiting. */
  remove: defineRoute({
    method: 'DELETE',
    path: '/hr/staff/:id/papers/:paperId',
    params: byPaper,
    query: z.object({ seen: paperSeenSchema }),
    response: 'empty',
    ...access,
  }),
  open: defineRoute({
    method: 'POST',
    path: '/hr/staff/:id/papers/:paperId/open',
    params: byPaper,
    response: staffPaperOpenSchema,
    ...access,
  }),
};
