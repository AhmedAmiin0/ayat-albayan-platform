import { CONVERSATION_CHANNELS } from '@ab/catalog';
import {
  crmContactFiltersSchema,
  type CrmContactFilters,
  type CrmField,
  type CrmInboxPerson,
  type CrmTag,
} from '@ab/shared';
import { t } from '@ab/web-kit';
import { STAGE_OPTIONS } from '@/features/messaging/contacts/api';
import type { FilterMenu } from './ContactFilters.types';

const F = t.crm.contacts.web.list.filter;

interface MenuSource {
  filters: CrmContactFilters;
  tags: readonly CrmTag[];
  people: readonly CrmInboxPerson[];
}

const named = (items: readonly { id: string; name: string }[]) =>
  items.map((i) => ({ value: i.id, label: i.name }));

/** The four menus in board order; an archived tag is not offered. */
export const filterMenus = ({ filters, tags, people }: MenuSource): FilterMenu[] => [
  {
    key: 'tag',
    label: F.tag,
    value: filters.tag ?? '',
    options: named(tags.filter((tag) => !tag.archived)),
  },
  {
    key: 'channel',
    label: F.channel,
    value: filters.channel ?? '',
    options: CONVERSATION_CHANNELS.map((c) => ({ value: c, label: t.crm.inbox.channel[c] })),
  },
  { key: 'stage', label: F.stage, value: filters.stage ?? '', options: STAGE_OPTIONS },
  { key: 'owner', label: F.owner, value: filters.owner ?? '', options: named(people) },
];

/** '' (the 'all' choice) drops the filter. */
const filterValue = (value: string): string | undefined => (value === '' ? undefined : value);

const menuPatch = crmContactFiltersSchema
  .pick({ tag: true, channel: true, stage: true, owner: true })
  .partial();

/** A menu's pick as a filter patch, checked like the list query checks it. */
export const pickPatch = (key: FilterMenu['key'], value: string): Partial<CrmContactFilters> =>
  menuPatch.parse({ [key]: filterValue(value) });

/** An empty search drops the filter. */
export const searchPatch = (q: string): Partial<CrmContactFilters> => ({ q: filterValue(q) });

/** The active custom-field filter as 'field: value', or null. */
export function fieldChip(fields: readonly CrmField[], filters: CrmContactFilters): string | null {
  const field = fields.find((f) => f.id === filters.field);
  return field === undefined ? null : `${field.name}: ${filters.value ?? ''}`;
}
