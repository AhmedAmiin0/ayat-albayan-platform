import type { StaffTree } from '@ab/client-core';
import { counted, formatPhone } from '@ab/core';
import type { CrmInboxRow } from '@ab/shared';
import { t } from '@ab/web-kit';
import { showsPhone } from '@/features/messaging/inbox/shared/mode';
import type { RowName } from './CrmRow.types';

/** The unread count in words for the row's name; nothing when all is read. */
export const unreadWords = (count: number): string =>
  count > 0 ? counted(t.crm.inbox.screen.unread, count) : '';

/**
 * The chat's name. An unnamed chat shows its number left to right for staff; a teacher's row
 * carries a ref, never a number, so it says the number is hidden from teachers instead.
 */
export function rowName(row: CrmInboxRow, mode: StaffTree): RowName {
  if (row.display_name) return { name: row.display_name, dir: undefined };
  return showsPhone(mode)
    ? { name: formatPhone(row.thread), dir: 'ltr' }
    : { name: t.crm.inbox.screen.hiddenNumber, dir: undefined };
}

/** The chat's owner for staff; a teacher sees only their own families, so no owner. */
export const rowOwner = (row: CrmInboxRow, mode: StaffTree): string | null =>
  mode === 'teacher' ? null : (row.assignee?.name ?? t.crm.inbox.tabs.unassigned);

export const ROW_CLASS =
  'grid gap-1 border-b border-rule px-2.5 py-3 text-ink no-underline hover:bg-sunk ' +
  'aria-[current=page]:bg-lapis-wash';
