import { useQuery } from '@tanstack/react-query';
import { canDo, meQuery, t } from '@ab/web-kit';
import { studentQuery } from '@/features/people/students';
import { teacherQuery } from '@/features/people/teachers';
import type { LessonChatProps, LessonChatView } from './LessonChat.types';

type Who = LessonChatProps['who'];

/** A student's chat is the family's: the guardian's number, named with the student. */
const LABELS: Record<Who, (name: string) => { label: string; text: string }> = {
  student: (name) => ({
    label: `${t.students.family.openChat} — ${name}`,
    text: t.students.family.openChat,
  }),
  teacher: (name) => ({
    label: t.inbox.openThread.replace('{name}', name),
    text: t.inbox.share.openChat,
  }),
};

/** inbox.read, and never a teacher (no family's number reaches her). */
function useMayChat(): boolean {
  const me = useQuery(meQuery).data;
  return canDo(me, 'inbox.read') && me?.role !== 'teacher';
}

/** Only the read for `who` runs, and only when the viewer may open the chat. */
function usePhones(who: Who | null, id: string): Record<Who, string | null | undefined> {
  const student = useQuery({ ...studentQuery(id), enabled: who === 'student' }).data;
  const teacher = useQuery({ ...teacherQuery(id), enabled: who === 'teacher' }).data;
  return { student: student?.guardian.phone_e164, teacher: teacher?.phone_e164 };
}

/** The lesson views carry no phone: the admin's own profile reads give it. */
export function useLessonChat({ who, id, name }: LessonChatProps): LessonChatView {
  const may = useMayChat();
  const phones = usePhones(may ? who : null, id);
  return { phone: may ? (phones[who] ?? null) : null, ...LABELS[who](name) };
}
