import { router as nav } from 'expo-router';
import { AppText } from '@ab/mobile-kit';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import { TabStack } from '@/core/nav/TabStack';
import { useStudentHref, useTreeBase } from '@/core/nav/tree-base';
import AdminChatLayout from '../../../../app/(admin-chat)/_layout';
import SalesChatLayout from '../../../../app/(sales-chat)/_layout';
import TeacherChatLayout from '../../../../app/(teacher-chat)/_layout';
import TabsLayout from '../../../../app/(tabs)/_layout';
import RootLayout from '../../../../app/_layout';
import SalesLayout from '../../../../app/sales/_layout';
import TeacherLayout from '../../../../app/teacher/_layout';

/** Any tree's chat: the links (TreeBase) and the mode (ThreadMode) its group gives it. */
function ChatStub() {
  return <AppText>{`chat base=${useTreeBase()} mode=${useThreadMode().kind}`}</AppText>;
}
const stub = (label: string) => () => <AppText>{label}</AppText>;
function StudentFileStub() {
  const to = useStudentHref();
  const base = useTreeBase();
  return (
    <AppText onPress={() => nav.push(to(`${base}/students/s1/attendance`))}>student-file</AppText>
  );
}
export const chatApp = {
  _layout: RootLayout,
  login: stub('login-screen'),
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': stub('admin-today'),
  '(admin-chat)/_layout': AdminChatLayout,
  '(admin-chat)/inbox/thread/[phone]': ChatStub,
  '(admin-chat)/inbox/student/[id]': StudentFileStub,
  '(admin-chat)/inbox/student/[id]/attendance': stub('chat-attendance'),
  '(admin-chat)/students/channel/[id]': ChatStub,
  'teacher/_layout': TeacherLayout,
  'teacher/today/_layout': TabStack,
  'teacher/today/index': stub('teacher-today'),
  '(teacher-chat)/_layout': TeacherChatLayout,
  '(teacher-chat)/teacher/chats/[ref]': ChatStub,
  '(teacher-chat)/teacher/messages/[studentId]': ChatStub,
  'sales/_layout': SalesLayout,
  'sales/inbox/_layout': TabStack,
  'sales/inbox/index': stub('sales-inbox'),
  '(sales-chat)/_layout': SalesChatLayout,
  '(sales-chat)/sales/inbox/book': stub('sales-book'),
  '(sales-chat)/sales/inbox/sales-course': stub('sales-course'),
  '(sales-chat)/sales/inbox/thread/[phone]': ChatStub,
  '(sales-chat)/sales/inbox/student/[id]': StudentFileStub,
  '(sales-chat)/sales/inbox/student/[id]/attendance': stub('chat-attendance'),
  '(sales-chat)/sales/students/channel/[id]': ChatStub,
};
