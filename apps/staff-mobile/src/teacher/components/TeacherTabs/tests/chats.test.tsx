import type { Permission } from '@ab/catalog';
import { screen } from '@testing-library/react-native';
import { renderWithQuery, teacherPagesClient } from '@/test/query';
import { pathKey, t, type TabItem } from '@ab/mobile-kit';
import { TeacherTabs } from '@/teacher/components/TeacherTabs/TeacherTabs';
import { mockCall } from '@ab/testing/mock-call';

const mockTabs = jest.fn();
const mockApi = mockCall();
mockApi.onRead(async () => ({
  id: 't1',
  display_name_ar: 'أبرار',
  tz: 'Africa/Cairo',
  students: [],
}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/ui/tabs/AppNativeTabs', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    AppNativeTabs: ({ tabs }: { tabs: TabItem[] }) => {
      mockTabs(tabs);
      return <Text>teacher-tabs</Text>;
    },
  };
});

const lastTabs = (): TabItem[] => mockTabs.mock.lastCall?.[0] ?? [];
const tab = (name: string) => lastTabs().find((item) => item.name === name);
const bar = () => lastTabs().filter((item) => !item.under && !item.hidden).map((item) => item.name);

test('the bar is today, schedule, student chat, students, more, in that order', async () => {
  await renderWithQuery(<TeacherTabs />, teacherPagesClient(true));
  await screen.findByText('teacher-tabs');
  expect(bar()).toEqual(['today', 'schedule', 'messages', 'students', 'more']);
  expect(tab('messages')?.title).toBe(t.teacherNav.messages);
  expect(tab('students')?.title).toBe(t.teacherNav.students);
});

test('the student chat tab leaves in the whatsapp chat mode', async () => {
  const client = teacherPagesClient(true, { teacher_student_chat_mode: 'whatsapp' });
  await renderWithQuery(<TeacherTabs />, client);
  await screen.findByText('teacher-tabs');
  expect(tab('messages')?.hidden).toBe(true);
  expect(bar()).toEqual(['today', 'schedule', 'students', 'more']);
});

test('reports and the WhatsApp chats are screens of the navigator, never tabs', async () => {
  await renderWithQuery(<TeacherTabs />, teacherPagesClient(true));
  await screen.findByText('teacher-tabs');
  expect(tab('reports')?.under).toBe('students');
  expect(tab('chats')?.under).toBe('more');
  expect(bar()).not.toContain('chats');
  expect(bar()).not.toContain('reports');
});

test('the chats route opens with inbox.read in the whatsapp chat mode', async () => {
  const client = teacherPagesClient(true, { teacher_student_chat_mode: 'whatsapp' });
  await renderWithQuery(<TeacherTabs />, client);
  await screen.findByText('teacher-tabs');
  expect(tab('chats')?.hidden).toBe(false);
});

test('the app chat mode (the default) closes the chats route', async () => {
  const client = teacherPagesClient(true);
  await renderWithQuery(<TeacherTabs />, client);
  await screen.findByText('teacher-tabs');
  expect(tab('chats')?.hidden).toBe(true);
});

test('the whatsapp chat mode without inbox.read still closes it', async () => {
  const client = teacherPagesClient(true, { teacher_student_chat_mode: 'whatsapp' });
  const permissions: Permission[] = ['self.teacher', 'lessons.read'];
  client.setQueryData(pathKey('/auth/me'), { role: 'teacher', permissions });
  await renderWithQuery(<TeacherTabs />, client);
  await screen.findByText('teacher-tabs');
  expect(tab('chats')?.hidden).toBe(true);
});
