import { AppText } from '@ab/mobile-kit';
import { TabStack } from '@/core/nav/TabStack';
import TabsLayout from '../../../../app/(tabs)/_layout';
import RootLayout from '../../../../app/_layout';
import TeacherLayout from '../../../../app/teacher/_layout';

const stub = (label: string) => () => <AppText>{label}</AppText>;
export const teacherApp = {
  _layout: RootLayout,
  login: stub('login-screen'),
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': stub('admin-today'),
  '(tabs)/inbox/_layout': TabStack,
  '(tabs)/inbox/index': stub('admin-inbox'),
  '(tabs)/students/_layout': TabStack,
  '(tabs)/students/index': stub('admin-students'),
  '(tabs)/more/_layout': TabStack,
  '(tabs)/more/index': stub('admin-more'),
  'teacher/_layout': TeacherLayout,
  'teacher/today/_layout': TabStack,
  'teacher/today/index': stub('teacher-today'),
  'teacher/schedule': stub('teacher-schedule'),
  'teacher/chats/_layout': TabStack,
  'teacher/chats/index': stub('teacher-chats'),
  'teacher/students/_layout': TabStack,
  'teacher/students/index': stub('teacher-students'),
  'teacher/messages/_layout': TabStack,
  'teacher/messages/index': stub('teacher-messages'),
  'teacher/reports/_layout': TabStack,
  'teacher/reports/index': stub('teacher-reports'),
  'teacher/more/_layout': TabStack,
  'teacher/more/index': stub('teacher-more'),
};

export const ADMIN_STUBS = ['admin-today', 'admin-inbox', 'admin-students', 'admin-more'];
