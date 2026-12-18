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
const WHATSAPP = { teacher_student_chat_mode: 'whatsapp' } as const;
const bar = () =>
  lastTabs()
    .filter((item) => !item.under && !item.hidden)
    .map((item) => item.name);

test('app mode (the default): the bar is today, schedule, student chat, students, more', async () => {
  await renderWithQuery(<TeacherTabs />, teacherPagesClient(true));
  await screen.findByText('teacher-tabs');
  expect(bar()).toEqual(['today', 'schedule', 'messages', 'students', 'more']);
  expect(tab('messages')?.title).toBe(t.teacherNav.messagesTab);
  expect(tab('students')?.title).toBe(t.teacherNav.students);
});

test('app mode closes the WhatsApp chats even with every old switch on', async () => {
  await renderWithQuery(<TeacherTabs />, teacherPagesClient(true));
  await screen.findByText('teacher-tabs');
  expect(tab('chats')?.hidden).toBe(true);
});

test('every bar label is one word, so it fits its fifth of the bar', async () => {
  await renderWithQuery(<TeacherTabs />, teacherPagesClient(true));
  await screen.findByText('teacher-tabs');
  const titles = bar().map((name) => tab(name)?.title ?? '');
  expect(titles.filter((title) => title.includes(' '))).toEqual([]);
});

test('whatsapp mode: the student chat tab leaves and the WhatsApp chats open', async () => {
  await renderWithQuery(<TeacherTabs />, teacherPagesClient(false, WHATSAPP));
  await screen.findByText('teacher-tabs');
  expect(tab('messages')?.hidden).toBe(true);
  expect(tab('chats')?.hidden).toBe(false);
  expect(bar()).toEqual(['today', 'schedule', 'students', 'more']);
});

test('reports and the WhatsApp chats are screens of the navigator, never tabs', async () => {
  await renderWithQuery(<TeacherTabs />, teacherPagesClient(true, WHATSAPP));
  await screen.findByText('teacher-tabs');
  expect(tab('reports')?.under).toBe('students');
  expect(tab('chats')?.under).toBe('more');
  expect(bar()).not.toContain('chats');
  expect(bar()).not.toContain('reports');
});

test('whatsapp mode without inbox.read still closes the chats', async () => {
  const client = teacherPagesClient(true, WHATSAPP);
  const permissions: Permission[] = ['self.teacher', 'lessons.read'];
  client.setQueryData(pathKey('/auth/me'), { role: 'teacher', permissions });
  await renderWithQuery(<TeacherTabs />, client);
  await screen.findByText('teacher-tabs');
  expect(tab('chats')?.hidden).toBe(true);
});
