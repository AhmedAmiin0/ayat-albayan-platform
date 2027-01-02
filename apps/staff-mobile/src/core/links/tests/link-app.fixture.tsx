import { AppText } from '@ab/mobile-kit';
import { useLocalSearchParams } from 'expo-router';
import { TabStack } from '@/core/nav/TabStack';
import TabsLayout from '../../../../app/(tabs)/_layout';
import RootLayout from '../../../../app/_layout';
import * as nativeIntent from '../../../../app/+native-intent';
import JoinLinkRoute from '../../../../app/link/join/[token]';
import ReportLinkRoute from '../../../../app/link/teacher-report/[lessonId]';
import TeacherLayout from '../../../../app/teacher/_layout';

const stub = (label: string) => () => <AppText>{label}</AppText>;

function ReportStub() {
  const { lessonId } = useLocalSearchParams<{ lessonId?: string }>();
  return <AppText>{`report-form ${lessonId ?? ''}`}</AppText>;
}

function RoomStub() {
  const { kind, id } = useLocalSearchParams<{ kind?: string; id?: string }>();
  return <AppText>{`room ${kind ?? ''} ${id ?? ''}`}</AppText>;
}

/** The real root, native intent, link routes and teacher layout; the screens beyond are stubs. */
export const linkApp = {
  '+native-intent': nativeIntent,
  _layout: RootLayout,
  login: stub('login-screen'),
  'link/teacher-report/[lessonId]': ReportLinkRoute,
  'link/join/[token]': JoinLinkRoute,
  'room/[kind]/[id]': RoomStub,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': stub('admin-today'),
  'assistant/_layout': TabStack,
  'assistant/lessons': stub('assistant-lessons'),
  'sales/_layout': TabStack,
  'sales/more': stub('sales-more'),
  'teacher/_layout': TeacherLayout,
  'teacher/today/_layout': TabStack,
  'teacher/today/index': stub('teacher-today'),
  'teacher/today/report/[lessonId]': ReportStub,
};
