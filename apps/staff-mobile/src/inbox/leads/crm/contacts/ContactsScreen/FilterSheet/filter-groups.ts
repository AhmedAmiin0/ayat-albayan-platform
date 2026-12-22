import { conversationChannelSchema } from '@ab/catalog';
import { crmContactStageSchema } from '@ab/shared';
import { type FilterPill, t } from '@ab/mobile-kit';
import type { PillGroup } from '@/inbox/leads/crm/contacts/parts/PillGroups/PillGroups.types';
import type { GroupsInput } from './FilterSheet.types';
import { ANY, channelPills, fieldPills, ownerPills, stagePills, tagPills } from './filter-choices';

type GroupKey = 'tag' | 'channel' | 'stage' | 'owner' | 'field';

interface GroupAsk {
  key: GroupKey;
  items: FilterPill<string>[];
  value: string | undefined;
  onChange: (value: string) => void;
}

const group = ({ key, value, ...rest }: GroupAsk): PillGroup => ({
  ...rest,
  key,
  label: t.crm.contacts.phone.filters[key],
  value: value ?? ANY,
});

/** «All» clears a filter; a value is kept trimmed. */
export const orNone = (value: string | undefined): string | undefined => {
  const text = value?.trim() ?? ANY;
  return text === ANY ? undefined : text;
};

/** The sheet's five pickers, in the board's order. */
export const filterGroups = ({ draft, set, ...lists }: GroupsInput): PillGroup[] => [
  group({
    key: 'tag',
    items: tagPills(lists.tags),
    value: draft.tag,
    onChange: (v) => set({ tag: orNone(v) }),
  }),
  group({
    key: 'channel',
    items: channelPills(),
    value: draft.channel,
    onChange: (v) => set({ channel: conversationChannelSchema.safeParse(v).data }),
  }),
  group({
    key: 'stage',
    items: stagePills(),
    value: draft.stage,
    onChange: (v) => set({ stage: crmContactStageSchema.safeParse(v).data }),
  }),
  group({
    key: 'owner',
    items: ownerPills(lists.me, lists.people),
    value: draft.owner,
    onChange: (v) => set({ owner: orNone(v) }),
  }),
  group({
    key: 'field',
    items: fieldPills(lists.fields),
    value: draft.field,
    onChange: (v) => set({ field: orNone(v), value: undefined }),
  }),
];
