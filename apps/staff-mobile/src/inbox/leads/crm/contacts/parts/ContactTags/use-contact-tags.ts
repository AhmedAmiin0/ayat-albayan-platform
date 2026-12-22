import { crmTagsQuery, type CrmContactTagAsk } from '@ab/client-core';
import type { CrmTag } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import type { ActionRow } from '@/inbox/leads/crm/contacts/parts/ActionRows/ActionRows.types';
import {
  catalogCalls,
  catalogWrites,
  contactWrites,
} from '@/inbox/leads/crm/contacts/contacts-api';
import { lastWriteError } from '@/inbox/leads/crm/contacts/contact-errors';
import { pickRead } from '@/inbox/leads/crm/contacts/parts/PickSheet';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';
import type { ContactTagsProps } from './ContactTags.types';

const G = t.crm.contacts.phone.tags;

/** A held tag on its tone; removable with contacts.edit. */
function tagRow(
  tag: CrmTag,
  untag: ((ask: CrmContactTagAsk) => void) | null,
  id: string,
): ActionRow {
  const remove = untag
    ? [
        {
          key: 'remove',
          label: G.remove,
          spoken: G.removeOne.replace('{name}', tag.name),
          variant: 'ghost' as const,
          onPress: () => untag({ id, tagId: tag.id }),
        },
      ]
    : [];
  return {
    key: tag.id,
    title: tag.name,
    chip: { label: tag.name, tone: tag.color },
    actions: remove,
  };
}

/** The contact's live tags; add one, remove one, or make a new one and add it at once. */
export function useContactTags(p: ContactTagsProps) {
  const tagsRead = useQuery(crmTagsQuery(catalogCalls));
  const all = tagsRead.data?.items ?? [];
  const [picking, setPicking] = useState(false);
  const [name, setName] = useState('');
  const tag = useContactsWrite(contactWrites.tag, () => setPicking(false));
  const untag = useContactsWrite(contactWrites.untag);
  const create = useContactsWrite(catalogWrites.addTag, (made: CrmTag) => {
    setName('');
    tag.mutate({ id: p.contactId, tagId: made.id });
  });
  const held = new Set(p.tagIds);
  const live = all.filter((g) => !g.archived);
  return {
    rows: live
      .filter((g) => held.has(g.id))
      .map((g) => tagRow(g, p.editable ? untag.mutate : null, p.contactId)),
    choices: live.filter((g) => !held.has(g.id)).map((g) => ({ value: g.id, label: g.name })),
    read: pickRead(tagsRead),
    picking,
    pick: () => {
      tag.reset();
      setPicking(true);
    },
    closePick: () => setPicking(false),
    add: (tagId: string) => tag.mutate({ id: p.contactId, tagId }),
    name,
    setName,
    create: () => {
      if (name.trim() !== '') create.mutate({ name: name.trim(), color: 0 });
    },
    busy: tag.isPending || untag.isPending || create.isPending,
    error: lastWriteError([tag, untag, create]),
  };
}
