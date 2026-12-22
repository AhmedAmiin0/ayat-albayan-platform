import { crmFieldsQuery, crmTagsQuery } from '@ab/client-core';
import { manyPhoneColumns, type CrmField, type CrmTag } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { catalogCalls } from '@/inbox/leads/crm/contacts/contacts-api';
import { useContactsAccess } from '@/inbox/leads/crm/contacts/use-contacts-access';
import { meFirst, useContactPeople } from '@/inbox/leads/crm/contacts/use-contact-people';
import { AUTO_OWNER, NO_OWNER } from '@/inbox/leads/crm/contacts/ImportScreen/import-settings';
import {
  COUNTRY_PILLS,
  RULE_PILLS,
  targetChoices,
  targetWord,
} from '@/inbox/leads/crm/contacts/ImportScreen/import-targets';
import type { ImportChoices } from '@/inbox/leads/crm/contacts/ImportScreen/ImportScreen.types';
import { pickRead } from '@/inbox/leads/crm/contacts/parts/PickSheet';
import type { PillGroup } from '@/inbox/leads/crm/contacts/parts/PillGroups/PillGroups.types';
import type { ImportMapProps } from './ImportMap.types';

const I = t.crm.contacts.phone.import;

const itemsOf = <T>(data: { items: T[] } | undefined): T[] => data?.items ?? [];

const tagPillsOf = (tags: readonly CrmTag[]) => [
  { value: '', label: I.noTag },
  ...tags.filter((g) => !g.archived).map((g) => ({ value: g.id, label: g.name })),
];

type People = readonly { id: string; name: string }[];

/** "Me" first when the viewer may own contacts (the run accepts only these people). */
const ownerPillsOf = (me: string | null, people: People) => [
  { value: NO_OWNER, label: I.ownerNone },
  { value: AUTO_OWNER, label: I.ownerAuto },
  ...meFirst(
    people.some((p) => p.id === me) ? me : null,
    people,
    t.crm.contacts.phone.filters.mine,
  ),
];

/** A column's line in the list: its sample and the target picked for it. */
const columnsOf = (p: ImportMapProps, fields: readonly CrmField[], open: (i: number) => void) =>
  p.job.columns.map((name, i) => ({
    key: `${String(i)}:${name}`,
    name,
    sample: p.job.samples[i] ?? '',
    target: targetWord(p.choices.mapping[i] ?? 'ignore', fields),
    open: () => open(i),
  }));

interface GroupsAsk {
  c: ImportChoices;
  set: (patch: Partial<ImportChoices>) => void;
  tags: readonly CrmTag[];
  people: People;
  me: string | null;
}

/** The rule, the local numbers' country, a tag for everyone and the owner. */
const choiceGroups = ({ c, set, tags, people, me }: GroupsAsk): PillGroup[] => [
  {
    key: 'rule',
    label: I.rule,
    items: RULE_PILLS,
    value: c.rule,
    onChange: (rule: string) => set({ rule }),
  },
  {
    key: 'country',
    label: I.country,
    items: COUNTRY_PILLS,
    value: c.country,
    onChange: (country: string) => set({ country }),
  },
  {
    key: 'tag',
    label: I.tag,
    items: tagPillsOf(tags),
    value: c.tag,
    onChange: (tag: string) => set({ tag, newTag: '' }),
  },
  {
    key: 'owner',
    label: I.owner,
    items: ownerPillsOf(me, people),
    value: c.owner,
    onChange: (owner: string) => set({ owner }),
  },
];

/** Each column's target (picked on a sheet), the duplicate rule, country, tag and owner. */
export function useImportMap(p: ImportMapProps) {
  const fieldsRead = useQuery(crmFieldsQuery(catalogCalls));
  const fields = itemsOf(fieldsRead.data);
  const tags = itemsOf(useQuery(crmTagsQuery(catalogCalls)).data);
  const people = useContactPeople(true);
  const { me } = useContactsAccess();
  const [column, setColumn] = useState<number | null>(null);
  const c = p.choices;
  const set = (patch: Partial<ImportChoices>) => p.onChange({ ...c, ...patch });
  const groups = choiceGroups({ c, set, tags, people, me });
  return {
    columns: columnsOf(p, fields, setColumn),
    twoPhones: manyPhoneColumns(c.mapping),
    sheetOpen: column !== null,
    sheetTitle: p.job.columns[column ?? -1] ?? '',
    targets: targetChoices(fields),
    targetsRead: pickRead(fieldsRead),
    pickTarget: (key: string) => {
      set({ mapping: p.choices.mapping.map((k, i) => (i === column ? key : k)) });
      setColumn(null);
    },
    closeSheet: () => setColumn(null),
    groups: groups.filter((g) => g.key !== 'owner'),
    ownerGroups: groups.filter((g) => g.key === 'owner'),
    newTag: c.newTag,
    setNewTag: (newTag: string) => set({ newTag, tag: '' }),
  };
}
