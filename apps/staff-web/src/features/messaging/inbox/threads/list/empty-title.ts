import { t } from '@ab/web-kit';
import type { InboxSearch } from '@/features/messaging/inbox/shared/search';

/** A search or a lead status hides chats; unread and a list are views, not filters. */
export const isFiltered = (search: InboxSearch): boolean => Boolean(search.q ?? search.f_status);

const TITLES: readonly (readonly [(search: InboxSearch) => boolean, string])[] = [
  [isFiltered, t.inbox.emptyFiltered],
  [(search) => search.unread === true, t.inbox.emptyUnread],
  [(search) => search.list !== undefined, t.inbox.lists.empty],
];

/** The empty-list title only applies when the list is truly empty, not filtered (docs/22 §4). */
export function emptyTitle(search: InboxSearch): string {
  return TITLES.find(([holds]) => holds(search))?.[1] ?? t.inbox.empty;
}
