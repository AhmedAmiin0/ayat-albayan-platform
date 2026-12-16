import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { pathKey, t } from '@ab/mobile-kit';
import { renderWithQuery, teacherPagesClient } from '@/test/query';
import { TeacherMoreScreen } from '@/teacher/screens/TeacherMoreScreen/TeacherMoreScreen';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onRead(
  byPath(
    jest
      .requireActual('@/test/account')
      .fetchWithProfile({ id: 't1', display_name_ar: 'أبرار', tz: 'Africa/Cairo', students: [] }),
  ),
);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));
jest.mock('@ab/mobile-kit/lib/session/sign-out', () => ({
  signOutDevice: jest.fn(async () => undefined),
}));

const GATED = [
  t.nav.conversations,
  t.teacherNav.payouts,
  t.teacherNav.statements,
  t.mobile.feedback.title,
];

test('«مستحقاتي» opens the per-lesson earnings (the monthly statements are inside it)', async () => {
  await renderWithQuery(<TeacherMoreScreen />, teacherPagesClient());
  await fireEvent.press(await screen.findByText(t.teacherNav.payouts));
  expect(router.push).toHaveBeenCalledWith('/teacher/more/earnings');
  expect(screen.queryByText(t.teacherNav.statements)).toBeNull();
});

test('«المواعيد المتاحة» is the first row (owner 2026-11-14) and opens her availability', async () => {
  await renderWithQuery(<TeacherMoreScreen />, teacherPagesClient());
  const row = await screen.findByText(t.availability.title);
  await fireEvent.press(row);
  expect(router.push).toHaveBeenCalledWith('/teacher/more/availability');
});

test('every switch off (the default): only availability stays', async () => {
  await renderWithQuery(<TeacherMoreScreen />, teacherPagesClient(false));
  expect(await screen.findByText(t.availability.title)).toBeTruthy();
  for (const title of GATED) expect(screen.queryByText(title)).toBeNull();
});

test('«أرباحي» off, «كشوف الشهر» on: a direct row to the statements', async () => {
  const client = teacherPagesClient(false, { teacher_statements_enabled: true });
  await renderWithQuery(<TeacherMoreScreen />, client);
  await fireEvent.press(await screen.findByText(t.teacherNav.statements));
  expect(router.push).toHaveBeenCalledWith('/teacher/more/payouts');
  expect(screen.queryByText(t.teacherNav.payouts)).toBeNull();
});

test('the meetings row follows the meetings keys, not a switch', async () => {
  const client = teacherPagesClient(false);
  client.setQueryData(pathKey('/auth/me'), { role: 'teacher', permissions: ['meetings.write'] });
  await renderWithQuery(<TeacherMoreScreen />, client);
  expect(await screen.findByText(t.mobileClassroom.meetingsRow)).toBeTruthy();
});

test('neither meetings.instant nor meetings.write: no meetings row', async () => {
  const client = teacherPagesClient(true);
  client.setQueryData(pathKey('/auth/me'), { role: 'teacher', permissions: ['inbox.read'] });
  await renderWithQuery(<TeacherMoreScreen />, client);
  await screen.findByText(t.availability.title);
  expect(screen.queryByText(t.mobileClassroom.meetingsRow)).toBeNull();
});

test('students and the student chat have tabs, so More holds neither row', async () => {
  await renderWithQuery(<TeacherMoreScreen />, teacherPagesClient(true));
  await screen.findByText(t.availability.title);
  expect(screen.queryByText(t.teacherNav.students)).toBeNull();
  expect(screen.queryByText(t.teacherNav.messages)).toBeNull();
});

test('the WhatsApp inbox is a row with inbox.read in the whatsapp chat mode, and opens the same screen', async () => {
  const client = teacherPagesClient(true, { teacher_student_chat_mode: 'whatsapp' });
  await renderWithQuery(<TeacherMoreScreen />, client);
  await fireEvent.press(await screen.findByText(t.nav.conversations));
  expect(router.push).toHaveBeenCalledWith('/teacher/chats');
});

test('the inbox row stays away in the app chat mode (the default)', async () => {
  await renderWithQuery(<TeacherMoreScreen />, teacherPagesClient(true));
  await screen.findByText(t.availability.title);
  expect(screen.queryByText(t.nav.conversations)).toBeNull();
});
