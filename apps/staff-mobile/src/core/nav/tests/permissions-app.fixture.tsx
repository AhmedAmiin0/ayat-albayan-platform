import { AppText } from '@ab/mobile-kit';
import { TabStack } from '@/core/nav/TabStack';
import TabsLayout from '../../../../app/(tabs)/_layout';
import RootLayout from '../../../../app/_layout';
import TeacherLayout from '../../../../app/teacher/_layout';

const stub = (label: string) => () => <AppText>{label}</AppText>;
export const permissionsApp = {
  _layout: RootLayout,
  login: stub('login'),
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': stub('today'),
  '(tabs)/schedule': stub('schedule'),
  '(tabs)/inbox/_layout': TabStack,
  '(tabs)/inbox/index': stub('inbox'),
  '(tabs)/students/_layout': TabStack,
  '(tabs)/students/index': stub('students'),
  '(tabs)/more/_layout': TabStack,
  '(tabs)/more/index': stub('more'),
  'teacher/_layout': TeacherLayout,
  'teacher/today/_layout': TabStack,
  'teacher/today/index': stub('t-today'),
  'teacher/schedule': stub('t-schedule'),
  'teacher/chats/_layout': TabStack,
  'teacher/chats/index': stub('t-chats'),
  'teacher/students/_layout': TabStack,
  'teacher/students/index': stub('t-students'),
  'teacher/messages/_layout': TabStack,
  'teacher/messages/index': stub('t-messages'),
  'teacher/reports/_layout': TabStack,
  'teacher/reports/index': stub('t-reports'),
  'teacher/more/_layout': TabStack,
  'teacher/more/index': stub('t-more'),
};
