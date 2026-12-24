import type { CrmContactRow, CrmTag } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { dayLabel } from '@/inbox/messages/days/day-label';
import { nameOf, reachText, stageWord } from '@/inbox/leads/crm/contacts/contact-words';
import type { ContactRowProps } from './ContactRow.types';

const C = t.crm.contacts.common;

/** The owner (or none) and the last contact's day on the server's clock. */
function lineOf(row: CrmContactRow, serverNow: string | null): string {
  const owner = row.owner?.name ?? C.noOwner;
  const at = row.last_contact_at;
  if (at === null || serverNow === null) return owner;
  return `${owner} · ${dayLabel(at, { now: new Date(serverNow) })}`;
}

/** The type, the stage, then each live tag on its tone; an archived tag is hidden. */
function chipsOf(row: CrmContactRow, tags: ReadonlyMap<string, CrmTag>) {
  const shown = row.tag_ids.flatMap((id) => {
    const tag = tags.get(id);
    return tag === undefined || tag.archived ? [] : [tag];
  });
  return {
    type: C.types[row.type],
    stage: row.stage === null ? null : stageWord(row.stage),
    tags: shown.map((tag) => ({ id: tag.id, label: tag.name, tone: tag.color })),
  };
}

/** The row's words and its two presses (open, tick). */
export function contactRow(p: ContactRowProps) {
  const name = nameOf(p.row);
  const chips = chipsOf(p.row, p.tags);
  return {
    body: {
      id: p.row.id,
      name,
      reach: reachText(p.row),
      line: lineOf(p.row, p.serverNow),
      ...chips,
    },
    pickLabel: t.crm.contacts.phone.list.pick.replace('{name}', name),
    open: () => p.onOpen(p.row),
    toggle: () => p.onToggle(p.row),
  };
}
