import { fireEvent, screen } from '@testing-library/react-native';
import { pathKey, t } from '@ab/mobile-kit';
import { teacherFixture } from '@ab/shared/testing';
import { router } from 'expo-router';
import { Linking } from 'react-native';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { TeacherContact } from './TeacherContact';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const TEACHER = teacherFixture({
  id: 't1',
  display_name_ar: 'أ. معلمة',
  phone_e164: '+966500000002',
});
const CHAT = t.inbox.openThread.replace('{name}', TEACHER.display_name_ar);
const WHATSAPP = t.students.whatsappTo.replace('{name}', TEACHER.display_name_ar);
const order = () =>
  screen
    .getAllByRole('button')
    .map((b) => (b === screen.queryByRole('button', { name: CHAT }) ? CHAT : WHATSAPP));

beforeEach(() => jest.clearAllMocks());

test('the in-app chat first, WhatsApp second', async () => {
  await renderWithQuery(<TeacherContact teacher={TEACHER} />);
  expect(screen.getByRole('button', { name: WHATSAPP })).toBeTruthy();
  expect(order()).toEqual([CHAT, WHATSAPP]);
  expect(screen.getByText(t.inbox.share.openChat)).toBeTruthy();
});

test('the chat opens inside the app with the teacher’s number', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  await renderWithQuery(<TeacherContact teacher={TEACHER} />);
  await fireEvent.press(screen.getByRole('button', { name: CHAT }));
  expect(router.push).toHaveBeenCalledWith('/inbox/thread/%2B966500000002');
  expect(open).not.toHaveBeenCalled();
});

test('without inbox.read only WhatsApp stays', async () => {
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions: ['teachers.read'] });
  await renderWithQuery(<TeacherContact teacher={TEACHER} />, client);
  expect(screen.getAllByRole('button')).toHaveLength(1);
  expect(screen.getByRole('button', { name: WHATSAPP })).toBeTruthy();
});

test('no phone on file: nothing', async () => {
  await renderWithQuery(<TeacherContact teacher={{ ...TEACHER, phone_e164: null }} />);
  expect(screen.queryAllByRole('button')).toHaveLength(0);
});
