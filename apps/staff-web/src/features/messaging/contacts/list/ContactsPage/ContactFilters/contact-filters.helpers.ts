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
import { fieldValueLabel } from '@/features/messaging/contacts/contact/FieldValueInput';
import type { FilterMenu } from './ContactFilters.types';

const F = t.crm.contacts.web.list.filter;

interface MenuSource {
  filters: CrmContactFilters;
  tags: readonly CrmTag[];
  people: readonly CrmInboxPerson[];
  me: string | null;
}

const named = (items: readonly { id: string; name: string }[]) =>
  items.map((i) => ({ value: i.id, label: i.name }));

/** «new» is a lead's and a student's status alike: the menu names whose (review 3.8). */
const STAGE_PREFIX = { lead: F.stageLead, student: F.stageStudent } as const;
const stageMenuOptions = STAGE_OPTIONS.map((o) => ({
  value: o.value,
  label: STAGE_PREFIX[o.value.startsWith('lead:') ? 'lead' : 'student'].replace('{stage}', o.label),
}));

/** «me» first for everyone, then the others who may own a contact. */
const ownerOptions = (people: readonly CrmInboxPerson[], me: string | null) => [
  ...(me === null ? [] : [{ value: me, label: F.mine }]),
  ...named(people.filter((p) => p.id !== me)),
];

/** A live tag, or the archived one a saved view still filters by (so the menu names it). */
const offeredTag = (filters: CrmContactFilters) => (tag: CrmTag) =>
  !tag.archived || tag.id === filters.tag;

/** The four menus in board order. */
export const filterMenus = ({ filters, tags, people, me }: MenuSource): FilterMenu[] => [
  {
    key: 'tag',
    label: F.tag,
    value: filters.tag ?? '',
    options: named(tags.filter(offeredTag(filters))),
  },
  {
    key: 'channel',
    label: F.channel,
    value: filters.channel ?? '',
    options: CONVERSATION_CHANNELS.map((c) => ({ value: c, label: t.crm.inbox.channel[c] })),
  },
  { key: 'stage', label: F.stage, value: filters.stage ?? '', options: stageMenuOptions },
  { key: 'owner', label: F.owner, value: filters.owner ?? '', options: ownerOptions(people, me) },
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

/** The active custom-field filter as 'field: value' (a yes/no reads yes or no), or null. */
export function fieldChip(fields: readonly CrmField[], filters: CrmContactFilters): string | null {
  const field = fields.find((f) => f.id === filters.field);
  return field === undefined
    ? null
    : `${field.name}: ${fieldValueLabel(field, filters.value ?? '')}`;
}
