import { crmTagsQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { usePermissions } from '@ab/web-kit';
import {
  catalogCalls,
  catalogWrites,
  contactWrites,
  useCrmWrite,
} from '@/features/messaging/contacts/api';
import type { ContactTagsProps } from './ContactTags.types';
import { tagChoices } from './contact-tags.helpers';

/** Add or remove a tag on one contact; with tags.manage a new tag is made and added inline. */
export function useContactTags({ contact, editable }: ContactTagsProps) {
  const { can } = usePermissions();
  const tags = useQuery(crmTagsQuery(catalogCalls)).data?.items ?? [];
  const add = useCrmWrite(contactWrites.tag);
  const remove = useCrmWrite(contactWrites.untag);
  const create = useCrmWrite(catalogWrites.addTag);
  const [picked, setPicked] = useState('');
  const [name, setName] = useState('');
  const id = contact.id;
  const choices = tagChoices(tags, contact.tag_ids);
  const tagWith = (tagId: string) => add.mutateAsync({ id, tagId });
  return {
    ...choices,
    editable,
    canPick: editable && choices.free.length > 0,
    inline: editable && can('tags.manage'),
    picked,
    setPicked,
    canAddPicked: picked !== '',
    addPicked: () => void tagWith(picked).then(() => setPicked('')),
    remove: (tagId: string) => remove.mutate({ id, tagId }),
    name,
    setName,
    canAddNew: name.trim() !== '',
    addNew: () =>
      void create
        .mutateAsync({ name: name.trim(), color: 0 })
        .then((tag) => tagWith(tag.id))
        .then(() => setName('')),
    busy: [add, remove, create].some((write) => write.isPending),
  };
}
