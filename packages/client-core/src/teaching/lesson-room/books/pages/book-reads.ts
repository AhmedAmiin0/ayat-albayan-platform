import type { RoomKind } from '@ab/schedule';
import { lessonBookRoutes, meetingBookRoutes } from '@ab/shared';
import type { Call } from '../../../../core/http';
import { routeQuery } from '../../../../core/query';
import type { BookReads } from './books-pages.types';

/** Each room's books on its own routes: a lesson's, or an internal meeting's (docs/82 §3). */
const READS: Readonly<Record<RoomKind, (call: Call) => BookReads>> = {
  lesson: (call) => ({
    list: (id) => routeQuery(call, lessonBookRoutes.list, { id, typed: '1' }),
    pages: (input) => call({ route: lessonBookRoutes.pages, ...input }),
    text: (input) => call({ route: lessonBookRoutes.text, ...input }),
  }),
  meeting: (call) => ({
    list: (id) => routeQuery(call, meetingBookRoutes.list, { id, typed: '1' }),
    pages: (input) => call({ route: meetingBookRoutes.pages, ...input }),
    text: (input) => call({ route: meetingBookRoutes.text, ...input }),
  }),
};

export const bookReads = (call: Call, kind: RoomKind): BookReads => READS[kind](call);
