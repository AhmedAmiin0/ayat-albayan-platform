import { myPaperRoutes as mine, staffPaperRoutes as office } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { PaperCalls, StaffPaperCalls } from './staff-papers.types';

export function staffPaperCalls(call: Call, id: string): StaffPaperCalls {
  return {
    uploadUrl: (body) => call({ route: office.uploadUrl, params: { id }, body }),
    add: (body) => call({ route: office.add, params: { id }, body }),
    open: (paperId) => call({ route: office.open, params: { id, paperId } }),
    accept: (paperId, body) => call({ route: office.accept, params: { id, paperId }, body }),
    remove: (paperId, seen) =>
      call({ route: office.remove, params: { id, paperId }, query: { seen } }),
  };
}

export function myPaperCalls(call: Call): PaperCalls {
  return {
    uploadUrl: (body) => call({ route: mine.uploadUrl, body }),
    add: (body) => call({ route: mine.add, body }),
    open: (paperId) => call({ route: mine.open, params: { paperId } }),
  };
}
