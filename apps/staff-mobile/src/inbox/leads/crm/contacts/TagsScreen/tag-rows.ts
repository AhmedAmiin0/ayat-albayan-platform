import { counted } from '@ab/core';
import type { CrmTag } from '@ab/shared';
import { t, type FilterPill } from '@ab/mobile-kit';
import { manageActions } from '@/inbox/leads/crm/contacts/parts/ActionRows';
import type { ActionRow } from '@/inbox/leads/crm/contacts/parts/ActionRows/ActionRows.types';

// A colour is never told by colour alone: each tone has its name.
const TONE_NAMES = ['green', 'gold', 'blue', 'pink', 'purple', 'teal'] as const;

const G = t.crm.contacts.phone.tagsScreen;

/** The six avatar tones by name, in catalog avatarTones order. */
export const TONES: FilterPill<string>[] = TONE_NAMES.map((name, i) => ({
  value: String(i),
  label: G.tones[name],
}));

/** The count and, when so, archived. */
const lineOf = (tag: CrmTag): string =>
  [counted(G.count, tag.contacts), ...(tag.archived ? [G.archived] : [])].join(' · ');

interface TagActs {
  edit: (tag: CrmTag) => void;
  archive: (tag: CrmTag) => void;
}

export const tagRow = (tag: CrmTag, act: TagActs): ActionRow => ({
  key: tag.id,
  title: tag.name,
  subtitle: lineOf(tag),
  // The chip names the tone: the tag's name is drawn once, as the title, where a long one shrinks
  // and never squeezes the row's buttons.
  chip: { label: TONES[tag.color]?.label ?? '', tone: tag.color },
  actions: manageActions({
    name: tag.name,
    archived: tag.archived,
    words: G,
    onEdit: () => act.edit(tag),
    onArchive: () => act.archive(tag),
  }),
});
