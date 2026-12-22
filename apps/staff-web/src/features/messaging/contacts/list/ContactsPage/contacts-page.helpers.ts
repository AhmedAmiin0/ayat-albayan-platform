import type { Permission } from '@ab/catalog';
import {
  CRM_CONTACTS_PAGE_SIZE,
  type CrmContactCounts,
  type CrmContactFilters,
  type CrmContactPage,
  type CrmContactRow,
  type CrmTag,
} from '@ab/shared';
import { t, type Clock } from '@ab/web-kit';
import {
  contactLine,
  contactLink,
  contactName,
  stageLabel,
  toneStyle,
  type ContactsBase,
  type ContactsSearch,
} from '@/features/messaging/contacts/api';
import { listTime } from '@/features/messaging/inbox';
import { allPicked } from './picks';

const W = t.crm.contacts;

const NARROWING = ['q', 'tag', 'channel', 'stage', 'owner', 'field', 'value'] as const;

const isNarrowed = (filters: CrmContactFilters): boolean =>
  NARROWING.some((key) => (filters[key] ?? '') !== '');

/** The counts are per view only, so a search or a filter has no known total. */
export const viewTotal = (
  filters: CrmContactFilters,
  counts: CrmContactCounts | undefined,
): number | null => (counts === undefined || isNarrowed(filters) ? null : counts[filters.view]);

/** The board's 'showing 1–25 of N'; `page` counts the pages walked past; none when empty. */
export function showingText(ask: { page: number; shown: number; total: number | null }): string {
  if (ask.shown === 0) return '';
  const from = ask.page * CRM_CONTACTS_PAGE_SIZE + 1;
  const to = ask.page * CRM_CONTACTS_PAGE_SIZE + ask.shown;
  const words = ask.total === null ? W.web.list.showingSome : W.web.list.showing;
  return words
    .replace('{from}', String(from))
    .replace('{to}', String(to))
    .replace('{total}', String(ask.total));
}

interface RowContext {
  base: ContactsBase;
  search: ContactsSearch;
  tags: ReadonlyMap<string, CrmTag>;
  picked: readonly CrmContactRow[];
  clock: Clock;
  serverNow: string;
}

const lastText = (at: string | null, ctx: RowContext): string =>
  at === null ? '' : listTime(at, ctx.clock, new Date(ctx.serverNow));

const isTag = (tag: CrmTag | undefined): tag is CrmTag => tag !== undefined;

/** One table row as the board shows it; the phones are masked. */
export const rowView = (row: CrmContactRow, ctx: RowContext) => ({
  row,
  id: row.id,
  link: contactLink(ctx.base, row.id, ctx.search),
  name: contactName(row),
  line: contactLine(row),
  channels: row.channels.map((c) => ({ key: c, label: t.crm.inbox.channel[c] })),
  type: W.common.type[row.type],
  stage: stageLabel(row.stage),
  tags: row.tag_ids
    .map((id) => ctx.tags.get(id))
    .filter(isTag)
    .map((tag) => ({ id: tag.id, name: tag.name, style: toneStyle(tag.color) })),
  owner: row.owner?.name ?? W.common.noOwner,
  last: lastText(row.last_contact_at, ctx),
  picked: ctx.picked.some((p) => p.id === row.id),
  pickLabel: W.web.list.selectRow.replace('{name}', contactName(row)),
});

const EMPTY_PAGE: CrmContactPage = { items: [], next_cursor: null, server_now: '' };

interface TableSource {
  base: ContactsBase;
  search: ContactsSearch;
  page: CrmContactPage | undefined;
  /** The page on screen is the last one while the next loads: its cursor is not walked twice. */
  loading: boolean;
  counts: CrmContactCounts | undefined;
  filters: CrmContactFilters;
  tags: readonly CrmTag[];
  picked: readonly CrmContactRow[];
  cursors: readonly string[];
  clock: Clock;
}

/** The rows, the showing line and the keyset steps of one page. */
export function tableView(src: TableSource) {
  const { items, next_cursor: next, server_now: serverNow } = src.page ?? EMPTY_PAGE;
  const tags = new Map(src.tags.map((tag) => [tag.id, tag]));
  const ctx = {
    base: src.base,
    search: src.search,
    tags,
    picked: src.picked,
    clock: src.clock,
    serverNow,
  };
  return {
    items,
    rows: items.map((row) => rowView(row, ctx)),
    allPicked: allPicked(src.picked, items),
    showing: showingText({
      page: src.cursors.length,
      shown: items.length,
      total: viewTotal(src.filters, src.counts),
    }),
    hasPrev: src.cursors.length > 0 && !src.loading,
    hasNext: next !== null && !src.loading,
    nextStack: next === null ? src.cursors : [...src.cursors, next],
  };
}

/** The header's actions by key; tags, fields and import pages live in the admin app only. */
export const headActions = (can: (key: Permission) => boolean, base: ContactsBase) => ({
  import: base === 'admin' && can('contacts.import'),
  tags: base === 'admin' && can('tags.manage'),
  fields: base === 'admin' && can('fields.manage'),
  create: can('contacts.edit'),
});
