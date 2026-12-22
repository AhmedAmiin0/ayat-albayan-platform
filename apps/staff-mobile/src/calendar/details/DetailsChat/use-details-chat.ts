import { t, useHolds } from '@ab/mobile-kit';
import { useQuery } from '@tanstack/react-query';
import { useInChat } from '@/core/nav/tree-base';
import { teacherQuery } from '@/more';
import { useSalesStudent } from '@/sales/sales';
import { studentProfileQuery } from '@/students';
import { CHAT_SOURCES, type ChatSource } from './details-chat.schemas';
import type { DetailsChatWho } from './details-chat.schemas';
import type { DetailsChatLabels, DetailsChatProps, DetailsChatView } from './DetailsChat.types';

type Input = Pick<DetailsChatProps, 'role' | 'who' | 'id'>;

/** A student's chat is the family's: the guardian's number, read with the student's name. */
const LABELS: Record<DetailsChatWho, (name: string) => DetailsChatLabels> = {
  student: (name) => ({
    label: t.students.family.openChat,
    accessibilityLabel: `${t.students.family.openChat} — ${name}`,
  }),
  teacher: (name) => ({
    label: t.inbox.share.openChat,
    accessibilityLabel: t.inbox.openThread.replace('{name}', name),
  }),
};

/** Where to read the number from; null when the viewer may not open the chat here. */
function useSource({ role, who, id }: Input): ChatSource | null {
  const reads = useHolds('inbox.read');
  const inChat = useInChat();
  const open = reads && !inChat && Boolean(id);
  return open ? CHAT_SOURCES[role][who] : null;
}

/** Each source's read, run only for the source in use; undefined while unknown. */
function usePhones(
  source: ChatSource | null,
  id: string,
): Record<ChatSource, string | null | undefined> {
  const on = (s: ChatSource) => source === s;
  const student = useQuery({ ...studentProfileQuery(id), enabled: on('adminStudent') }).data;
  const teacher = useQuery({ ...teacherQuery(id), enabled: on('adminTeacher') }).data;
  const sales = useSalesStudent(on('salesStudent') ? id : '').data;
  return {
    adminStudent: student?.guardian.phone_e164,
    adminTeacher: teacher?.phone_e164,
    salesStudent: sales?.student.guardian_phone,
  };
}

/** The number the chat opens with, read only when the viewer may open it, and its labels. */
export function useDetailsChat(input: DetailsChatProps): DetailsChatView {
  const source = useSource(input);
  const phones = usePhones(source, input.id ?? '');
  const phone = source ? (phones[source] ?? null) : null;
  return { phone, ...LABELS[input.who](input.name) };
}
