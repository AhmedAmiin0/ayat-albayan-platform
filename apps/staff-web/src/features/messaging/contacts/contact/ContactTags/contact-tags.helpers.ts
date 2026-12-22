import type { CrmTag } from '@ab/shared';
import { t } from '@ab/web-kit';
import { toneStyle } from '@/features/messaging/contacts/api';

const C = t.crm.contacts.web.contact;

/** The contact's tags as chips, and the live tags it does not have yet. */
export function tagChoices(all: readonly CrmTag[], held: readonly string[]) {
  const chips = all
    .filter((tag) => held.includes(tag.id))
    .map((tag) => ({
      id: tag.id,
      name: tag.name,
      style: toneStyle(tag.color),
      removeLabel: C.removeTag.replace('{name}', tag.name),
    }));
  const free = all.filter((tag) => !tag.archived && !held.includes(tag.id));
  return { chips, free: free.map((tag) => ({ value: tag.id, label: tag.name })) };
}
