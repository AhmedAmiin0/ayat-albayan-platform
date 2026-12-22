import { CONVERSATION_CHANNELS } from '@ab/catalog';
import { crmContactStageSchema, type CrmField, type CrmTag } from '@ab/shared';
import { t, type FilterPill } from '@ab/mobile-kit';
import { filterStageWord } from '@/inbox/leads/crm/contacts/contact-words';
import { meFirst } from '@/inbox/leads/crm/contacts/use-contact-people';

/** The «all» pill of every filter: no filter. */
export const ANY = '';

const any = (): FilterPill<string> => ({ value: ANY, label: t.crm.contacts.phone.filters.any });

const live = <T extends { archived: boolean }>(items: readonly T[]): T[] =>
  items.filter((i) => !i.archived);

export const tagPills = (tags: readonly CrmTag[]): FilterPill<string>[] => [
  any(),
  ...live(tags).map((tag) => ({ value: tag.id, label: tag.name })),
];

export const channelPills = (): FilterPill<string>[] => [
  any(),
  ...CONVERSATION_CHANNELS.map((c) => ({ value: c, label: t.crm.inbox.channel[c] })),
];

export const stagePills = (): FilterPill<string>[] => [
  any(),
  ...crmContactStageSchema.options.map((s) => ({ value: s, label: filterStageWord(s) })),
];

export const fieldPills = (fields: readonly CrmField[]): FilterPill<string>[] => [
  any(),
  ...live(fields).map((f) => ({ value: f.id, label: f.name })),
];

interface Person {
  id: string;
  name: string;
}

/** «أنا» first for everyone, then the people who may own a contact. */
export const ownerPills = (me: string | null, people: readonly Person[]): FilterPill<string>[] => [
  any(),
  ...meFirst(me, people, t.crm.contacts.phone.filters.mine),
];
