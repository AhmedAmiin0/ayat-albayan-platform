import { formatPhone } from '@ab/core';
import type { CrmContactDetail, CrmNameSource } from '@ab/shared';
import { t, type Clock } from '@ab/web-kit';
import {
  contactName,
  handleText,
  stageLabel,
  type ContactsBase,
} from '@/features/messaging/contacts/api';
import type { RecordRef } from '@/features/messaging/contacts/contact/RecordLink';
import { fullTime } from '@/features/messaging/inbox';

const C = t.crm.contacts.web.contact;

interface RecordItem {
  ref: RecordRef;
  label: string;
}

const studentLabel = (i: number, all: number) => (all > 1 ? `${C.student} ${i + 1}` : C.student);

/** The linked records, as links to today's admin pages (sales shows them as text). */
function recordsOf(c: CrmContactDetail) {
  const teacher = c.links.teacher_id;
  const lead: RecordItem[] =
    c.links.lead_id === null
      ? []
      : [{ ref: { kind: 'lead', q: c.phones[0] ?? c.name ?? '' }, label: C.lead }];
  const teachers: RecordItem[] =
    teacher === null ? [] : [{ ref: { kind: 'teacher', id: teacher }, label: C.teacher }];
  const students: RecordItem[] = c.student_ids.map((id, i) => ({
    ref: { kind: 'student', id },
    label: studentLabel(i, c.student_ids.length),
  }));
  return { students, teachers, lead };
}

type Records = ReturnType<typeof recordsOf>;

/** The record the name is read from: a guardian's family opens on its first student's page. */
const SOURCE: Readonly<Record<CrmNameSource, (r: Records) => RecordItem | undefined>> = {
  guardian: (r) => r.students[0],
  teacher: (r) => r.teachers[0],
  lead: (r) => r.lead[0],
  typed: () => undefined,
};

const channelsOf = (c: CrmContactDetail) => ({
  phones: c.phones.map((p) => ({ key: p, text: formatPhone(p) })),
  handles: c.handles.map((h) => ({
    key: `${h.channel}:${h.handle}`,
    channel: t.crm.inbox.channel[h.channel],
    text: handleText(h),
  })),
  chats: c.chats.flatMap((ch) =>
    ch.status === null
      ? []
      : [
          {
            key: ch.conversation_id,
            line: C.chatStatus.replace('{status}', t.crm.inbox.status[ch.status]),
          },
        ],
  ),
  owner: c.owner === null ? t.crm.contacts.common.noOwner : C.owner.replace('{name}', c.owner.name),
});

/** What the contact is and where it stands: its type, and its stage when it has one. */
const factsOf = (c: CrmContactDetail): string[] => [
  C.type.replace('{type}', t.crm.contacts.common.type[c.type]),
  ...(c.stage === null ? [] : [C.stage.replace('{stage}', stageLabel(c.stage))]),
];

/** One contact as its page shows it; notes and chat status only while the inbox is on. */
export function contactView(c: CrmContactDetail, ctx: { base: ContactsBase; clock: Clock }) {
  const records = recordsOf(c);
  const source = SOURCE[c.name_source](records);
  return {
    name: contactName(c),
    facts: factsOf(c),
    sourceText: C.nameFrom[c.name_source],
    source: source ?? null,
    linked: ctx.base === 'admin',
    records: [...records.students, ...records.teachers, ...records.lead],
    channels: channelsOf(c),
    notes:
      c.notes?.map((n) => ({
        id: n.id,
        head: `${n.author.name} · ${fullTime(n.created_at, ctx.clock)}`,
        body: n.body,
      })) ?? null,
    chatPhone: c.chats.find((ch) => ch.phone !== null)?.phone ?? null,
  };
}
