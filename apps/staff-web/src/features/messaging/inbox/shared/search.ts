import { LEAD_STATUSES, type LeadStatus } from '@ab/catalog';
import { E164_RE } from '@ab/core';
import { THREAD_REF_RE } from '@ab/shared';
import { z } from 'zod';
import { inboxResultTabSearch, type InboxResultTab } from './result-tab.schemas';

/** No `sort` means newest message first. */
export const THREAD_SORTS = ['unread', 'name'] as const;
export type ThreadSort = (typeof THREAD_SORTS)[number];

/**
 * /admin/inbox URL state: the open thread (E.164, a teacher's thread ref), the list's search,
 * unread filter, order, lead status (`f_status`, R-NFR-08) and page. One route with search
 * params, so the list keeps its filters while threads open and close.
 */
export type InboxSearch = {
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
};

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

const isThreadKey = (key: string): boolean => E164_RE.test(key) || THREAD_REF_RE.test(key);

/** Route `validateSearch`: a bad phone closes the thread; blank search, unknown sort/status, a non-id list drop; bad page → 1. */
export function parseInboxSearch(s: Record<string, unknown>): InboxSearch {
  const page = Number(s['page']);
  const out: InboxSearch = { page: Number.isInteger(page) && page > 1 ? page : 1 };
  const phone = typeof s['phone'] === 'string' ? s['phone'].trim() : '';
  const q = typeof s['q'] === 'string' ? s['q'].trim() : '';
  if (isThreadKey(phone)) out.phone = phone;
  if (q) out.q = q;
  if (s['unread'] === true || s['unread'] === 'true') out.unread = true;
  const sort = pick(THREAD_SORTS, s['sort']);
  if (sort) out.sort = sort;
  const status = pick(LEAD_STATUSES, s['f_status']);
  if (status) out.f_status = status;
  if (typeof s['list'] === 'string' && UUID.test(s['list'])) out.list = s['list'];
  if (s['calls'] === true || s['calls'] === 'true') out.calls = true;
  return { ...out, ...anchorOf(s.msg, out.phone), ...courseParam(s), ...tabParam(s) };
}

/** Another chat opens live: the list's state without the old chat's anchor (docs/37). */
export function openChat(search: InboxSearch, phone: string): InboxSearch {
  const { msg: _anchor, ...list } = search;
  return { ...list, phone };
}
