import { AppText } from '@ab/mobile-kit';
import { TabStack } from '@/core/nav/TabStack';
import TabsLayout from '../../../../app/(tabs)/_layout';
import RootLayout from '../../../../app/_layout';
import AssistantLayout from '../../../../app/assistant/_layout';
import SalesLayout from '../../../../app/sales/_layout';
import TeacherLayout from '../../../../app/teacher/_layout';

export const SALES = [
  'inbox.read',
  'inbox.send',
  'self.sales',
  'self.sales_academy',
  'self.sales_earnings',
  'classroom.join',
];
const stub = (label: string) => () => <AppText>{label}</AppText>;
export const rolesApp = {
  _layout: RootLayout,
  login: stub('login-screen'),
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': stub('admin-today'),
  '(tabs)/more/_layout': TabStack,
  '(tabs)/more/index': stub('admin-more'),
  'teacher/_layout': TeacherLayout,
  'teacher/today/index': stub('teacher-today'),
  'sales/_layout': SalesLayout,
  'sales/inbox/_layout': TabStack,
  'sales/inbox/index': stub('sales-inbox'),
  'sales/students': stub('sales-students'),
  'sales/schedule': stub('sales-schedule'),
  'sales/more/_layout': TabStack,
  'sales/more/index': stub('sales-more'),
  'assistant/_layout': AssistantLayout,
  'assistant/lessons/_layout': TabStack,
  'assistant/lessons/index': stub('assistant-lessons'),
  'assistant/more/_layout': TabStack,
  'assistant/more/index': stub('assistant-more'),
  'pay-done': stub('pay-done'),
};
