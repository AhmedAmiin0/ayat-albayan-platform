import { LEAD_STATUSES, type LeadStatus } from '@ab/catalog';
import { E164_RE } from '@ab/core';
import { z } from 'zod';
import { inboxResultTabSearch, type InboxResultTab } from './result-tab.schemas';

/** No `sort` means newest message first. */
export const THREAD_SORTS = ['unread', 'name'] as const;
export type ThreadSort = (typeof THREAD_SORTS)[number];

/**
 * /admin/inbox URL state: the open thread (E.164), the list's search, unread filter, order, lead
 * status (`f_status`, R-NFR-08) and page. One route with search params, so the list keeps its
 * filters while threads open and close.
 */
export interface InboxSearch {
  phone?: string;
  q?: string;
  unread?: true;
  sort?: ThreadSort;
  f_status?: LeadStatus;
  /** An unknown list id falls back to all chats (docs/22 §4). */
  list?: string;
  calls?: true;
  /** A search hit to open the chat at (docs/37): only with `phone`; removed = the live chat. */
  msg?: string;
  /** A student id whose course wizard opens on the chat. */
  course?: string;
  /** The open search tab (chats or message text); none = the default for the results. */
  tab?: InboxResultTab;
  page: number;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The anchor survives only as a message id inside an open chat. */
const anchorOf = (msg: unknown, phone: string | undefined): { msg?: string } =>
  phone && typeof msg === 'string' && UUID.test(msg) ? { msg } : {};

const pick = <T extends string>(all: readonly T[], v: unknown): T | undefined =>
  all.find((x) => x === v);

/** `course`: a student id (uuid) only, else nothing. */
const courseSchema = z.object({ course: z.uuid().optional().catch(undefined) });
const courseParam = (s: Record<string, unknown>): Pick<InboxSearch, 'course'> => {
  const { course } = courseSchema.parse(s);
  return course ? { course } : {};
};

const tabParam = (s: Record<string, unknown>): Pick<InboxSearch, 'tab'> => {
  const { tab } = inboxResultTabSearch.parse(s);
  return tab ? { tab } : {};
};

const trimmed = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const isOn = (v: unknown): boolean => v === true || v === 'true';
const idOf = (v: unknown): string => (typeof v === 'string' && UUID.test(v) ? v : '');

function pageOf(v: unknown): number {
  const page = Number(v);
  return Number.isInteger(page) && page > 1 ? page : 1;
}

const flagParams = (s: Record<string, unknown>): Pick<InboxSearch, 'unread' | 'calls'> => ({
  ...(isOn(s.unread) ? { unread: true } : {}),
  ...(isOn(s.calls) ? { calls: true } : {}),
});

function choiceParams(s: Record<string, unknown>): Pick<InboxSearch, 'sort' | 'f_status' | 'list'> {
  const sort = pick(THREAD_SORTS, s.sort);
  const status = pick(LEAD_STATUSES, s.f_status);
  const list = idOf(s.list);
  return {
    ...(sort ? { sort } : {}),
    ...(status ? { f_status: status } : {}),
    ...(list ? { list } : {}),
  };
}

/**
 * Route `validateSearch`: a bad phone closes the thread; blank search, unknown sort/status, a
 * non-id list drop; bad page → 1.
 */
export function parseInboxSearch(s: Record<string, unknown>): InboxSearch {
  const phone = trimmed(s.phone);
  const q = trimmed(s.q);
  const out: InboxSearch = {
    page: pageOf(s.page),
    ...(E164_RE.test(phone) ? { phone } : {}),
    ...(q ? { q } : {}),
    ...flagParams(s),
    ...choiceParams(s),
  };
  return { ...out, ...anchorOf(s.msg, out.phone), ...courseParam(s), ...tabParam(s) };
}

/** Another chat opens live: the list's state without the old chat's anchor (docs/37). */
export function openChat(search: InboxSearch, phone: string): InboxSearch {
  const { msg: _anchor, ...list } = search;
  return { ...list, phone };
}
