import * as Sharing from 'expo-sharing';
import { AppText } from '@ab/mobile-kit';
import { TabStack } from '@/core/nav/TabStack';
import { useTreeBase } from '@/core/nav/tree-base';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import AdminChatLayout from '../../../../app/(admin-chat)/_layout';
import SalesChatLayout from '../../../../app/(sales-chat)/_layout';
import TabsLayout from '../../../../app/(tabs)/_layout';
import TeacherChatLayout from '../../../../app/(teacher-chat)/_layout';
import RootLayout from '../../../../app/_layout';
import AssistantLayout from '../../../../app/assistant/_layout';
import SalesLayout from '../../../../app/sales/_layout';
import ShareRoute from '../../../../app/share';
import TeacherLayout from '../../../../app/teacher/_layout';

function ChooserStub() {
  const items = Sharing.getSharedPayloads().length;
  return (
    <AppText>{`chooser base=${useTreeBase()} mode=${useThreadMode().kind} items=${items}`}</AppText>
  );
}
const stub = (label: string) => () => <AppText>{label}</AppText>;
export const shareApp = {
  _layout: RootLayout,
  login: stub('login-screen'),
  share: ShareRoute,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': stub('admin-today'),
  '(tabs)/inbox/_layout': TabStack,
  '(tabs)/inbox/index': stub('admin-inbox'),
  '(tabs)/inbox/[id]': stub('lead-detail'),
  '(admin-chat)/_layout': AdminChatLayout,
  '(admin-chat)/inbox/share': ChooserStub,
  'teacher/_layout': TeacherLayout,
  'teacher/today/_layout': TabStack,
  'teacher/today/index': stub('teacher-today'),
  '(teacher-chat)/_layout': TeacherChatLayout,
  '(teacher-chat)/teacher/chats/share': ChooserStub,
  '(teacher-chat)/teacher/chats/[phone]': stub('teacher-chat'),
  'sales/_layout': SalesLayout,
  'sales/inbox/_layout': TabStack,
  'sales/inbox/index': stub('sales-inbox'),
  '(sales-chat)/_layout': SalesChatLayout,
  '(sales-chat)/sales/inbox/share': ChooserStub,
  'assistant/_layout': AssistantLayout,
  'assistant/lessons/_layout': TabStack,
  'assistant/lessons/index': stub('assistant-lessons'),
};
