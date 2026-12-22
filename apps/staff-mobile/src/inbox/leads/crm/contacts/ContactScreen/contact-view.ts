import { formatPhone } from '@ab/core';
import type { CrmContactDetail } from '@ab/shared';
import type { Href } from 'expo-router';
import { ltr, t } from '@ab/mobile-kit';
import { inTree, type TreeBase } from '@/core/nav/tree-base';
import { chatHref, leadHref, studentHref } from '@/inbox/leads/crm/contacts/contact-links';
import { nameOf, stageWord } from '@/inbox/leads/crm/contacts/contact-words';
import type { ActionRow } from '@/inbox/leads/crm/contacts/parts/ActionRows/ActionRows.types';
import type { RecordLink } from './ContactScreen.types';

const P = t.crm.contacts.phone.contact;

/** Today's screens of the official records; a guardian is reached through their students. */
export function recordLinks(c: CrmContactDetail, base: TreeBase): RecordLink[] {
  const lead = c.links.lead_id === null ? null : leadHref(base, c.links.lead_id);
  const teacher = c.links.teacher_id;
  return [
    ...(lead === null ? [] : [{ key: 'lead', label: P.openLead, href: lead }]),
    ...c.student_ids.map((id, i) => ({
      key: id,
      label: P.openStudent.replace('{n}', String(i + 1)),
      href: studentHref(base, id),
    })),
    ...(teacher === null || base !== ''
      ? []
      : [
          { key: 'teacher', label: P.openTeacher, href: inTree(base, `/more/teachers/${teacher}`) },
        ]),
  ];
}

/** A chat: channel, number, owner and, with the inbox on, its status; a number opens its chat. */
export function chatLines(c: CrmContactDetail, base: TreeBase, go: (href: Href) => void) {
  return c.chats.map((chat): ActionRow => {
    const phone = chat.phone;
    const open = phone === null ? [] : [openChat(() => go(chatHref(base, phone)))];
    return {
      key: chat.conversation_id,
      title: t.crm.inbox.channel[chat.channel],
      meta: phone === null ? undefined : ltr(formatPhone(phone)),
      subtitle: [
        chat.assignee?.name ?? t.crm.contacts.common.noOwner,
        ...(chat.status === null ? [] : [t.crm.inbox.status[chat.status]]),
      ].join(' · '),
      actions: open,
    };
  });
}

const openChat = (onPress: () => void) => ({
  key: 'open',
  label: P.openChat,
  spoken: P.openChat,
  variant: 'ghost' as const,
  onPress,
});

export const handleLines = (c: CrmContactDetail): ActionRow[] =>
  c.handles.map((h) => ({
    key: `${h.channel}:${h.handle}`,
    title: t.crm.inbox.channel[h.channel],
    meta: ltr(`@${h.handle}`),
    actions: [],
  }));

export const chipWords = (c: CrmContactDetail) => ({
  type: t.crm.contacts.common.types[c.type],
  stage: c.stage === null ? null : stageWord(c.stage),
});

/** Everything the screen shows of a read contact. */
export const contactView = (c: CrmContactDetail, base: TreeBase, go: (href: Href) => void) => ({
  contact: c,
  name: nameOf(c),
  source: t.crm.contacts.common.nameSource[c.name_source],
  chips: chipWords(c),
  links: recordLinks(c, base),
  chats: chatLines(c, base, go),
  handles: handleLines(c),
});
