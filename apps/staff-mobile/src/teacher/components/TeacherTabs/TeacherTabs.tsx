import { t, AppNativeTabs, type TabItem } from '@ab/mobile-kit';
import { useTeacherPageOn } from '@/teacher/lib/teacher-pages';
import { useChatsOn } from '@/teacher/lib/use-chats-on';
import { TeacherScope } from '@/teacher/components/TeacherScope';

interface TabGates {
  messagesOn: boolean;
  chatsOn: boolean;
}

/**
 * Five tabs, Android's bar limit. Reports and the WhatsApp chats stay routes of the navigator
 * (`under`): reports from the students tab, chats from a row in More. A closed gate is a
 * protected route, not a tab with a dead area (the bar is our own JS bar, see AppNativeTabs).
 */
const tabItems = ({ messagesOn, chatsOn }: TabGates): TabItem[] => [
  { name: 'today', title: t.teacherNav.today, icon: 'today' },
  { name: 'schedule', title: t.teacherNav.calendar, icon: 'teacherSchedule' },
  { name: 'messages', title: t.teacherNav.messagesTab, icon: 'inbox', hidden: !messagesOn },
  { name: 'students', title: t.teacherNav.students, icon: 'students' },
  { name: 'more', title: t.mobile.more, icon: 'more' },
  { name: 'reports', title: t.teacherNav.reports, icon: 'reports', under: 'students' },
  { name: 'chats', title: t.nav.conversations, icon: 'inbox', under: 'more', hidden: !chatsOn },
];

/**
 * Teacher tabs, inside TeacherScope (teacher mode, the not-linked screen); an open chat is a full
 * screen above them (app/(teacher-chat)). Push registration is mounted by app/teacher/_layout.tsx
 * (teachers hold notifications.push).
 */
export function TeacherTabs() {
  const pageOn = useTeacherPageOn();
  const chatsOn = useChatsOn();
  return (
    <TeacherScope>
      <AppNativeTabs tabs={tabItems({ messagesOn: pageOn('messages'), chatsOn })} />
    </TeacherScope>
  );
}
