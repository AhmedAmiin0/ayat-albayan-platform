import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { TeacherChatPanel } from '@/ops/settings/TeacherChatPanel';
import { aTeacherChatView, mockApi } from './teacher-chat.testing';

jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.teacherChatAdmin;

test('settings.read alone: the setting shows, with no Save and a note why', async () => {
  mockApi.onRead(async ({ path }) =>
    path === '/auth/me'
      ? { role: 'admin', permissions: ['settings.read'] }
      : aTeacherChatView({ mode: 'whatsapp' }),
  );
  await renderWithQuery(<TeacherChatPanel />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText(W.readOnly)).toBeTruthy();
  const whatsapp = screen.getByRole('radio', { name: W.modes.whatsapp });
  expect(whatsapp.props.accessibilityState.checked).toBe(true);
  expect(screen.queryByRole('button', { name: W.save })).toBeNull();
});
