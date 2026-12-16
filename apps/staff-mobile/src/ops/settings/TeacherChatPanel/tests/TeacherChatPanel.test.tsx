import { ApiError } from '@ab/client-core';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { TeacherChatPanel } from '@/ops/settings/TeacherChatPanel';
import { aTeacherChatView, MAIN, mockApi } from './teacher-chat.testing';

jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.teacherChatAdmin;
const PATH = '/admin/teacher-chat';
const radio = (name: string) => screen.getByRole('radio', { name });

beforeEach(() => mockApi.reset());

test('app mode: the mode is chosen, no number picker, Save waits for a change', async () => {
  mockApi.answer('GET', PATH, aTeacherChatView());
  await renderWithQuery(<TeacherChatPanel />);
  expect(await screen.findByText(t.settings.hints.teacherStudentChatMode)).toBeTruthy();
  expect(radio(W.modes.app).props.accessibilityState.checked).toBe(true);
  expect(screen.queryByRole('radio', { name: W.usualNumber })).toBeNull();
  const save = screen.getByRole('button', { name: W.save });
  expect(save.props.accessibilityState.disabled).toBe(true);
});

test('WhatsApp with a chosen number saves both and says so', async () => {
  mockApi.answer('GET', PATH, aTeacherChatView());
  mockApi.answer('PUT', PATH, aTeacherChatView({ mode: 'whatsapp', number_id: MAIN }));
  await renderWithQuery(<TeacherChatPanel />);
  await fireEvent.press(await screen.findByRole('radio', { name: W.modes.whatsapp }));
  expect(radio(W.usualNumber).props.accessibilityState.checked).toBe(true);
  await fireEvent.press(radio(`Main line · ${t.numbers.purpose.chat}`));
  await fireEvent.press(screen.getByRole('button', { name: W.save }));
  expect(await screen.findByText(W.saved)).toBeTruthy();
  expect(mockApi.writes()).toEqual([
    { method: 'PUT', path: PATH, body: { mode: 'whatsapp', number_id: MAIN } },
  ]);
});

test('the usual number is sent as null', async () => {
  mockApi.answer('GET', PATH, aTeacherChatView({ mode: 'whatsapp', number_id: MAIN }));
  mockApi.answer('PUT', PATH, aTeacherChatView({ mode: 'whatsapp' }));
  await renderWithQuery(<TeacherChatPanel />);
  await fireEvent.press(await screen.findByRole('radio', { name: W.usualNumber }));
  await fireEvent.press(screen.getByRole('button', { name: W.save }));
  expect(await screen.findByText(W.saved)).toBeTruthy();
  expect(mockApi.writes()[0]?.body).toEqual({ mode: 'whatsapp', number_id: null });
});

test('without the ref secret WhatsApp is disabled and the reason is shown', async () => {
  mockApi.answer('GET', PATH, aTeacherChatView({ ref_ready: false }));
  await renderWithQuery(<TeacherChatPanel />);
  expect(await screen.findByText(W.refNotReady)).toBeTruthy();
  expect(radio(W.modes.whatsapp).props.accessibilityState.disabled).toBe(true);
});

test('a 409 is said in words and the choice stays', async () => {
  mockApi.answer('GET', PATH, aTeacherChatView());
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'number_disabled' })));
  await renderWithQuery(<TeacherChatPanel />);
  await fireEvent.press(await screen.findByRole('radio', { name: W.modes.whatsapp }));
  await fireEvent.press(screen.getByRole('button', { name: W.save }));
  expect(await screen.findByText(W.errors.number_disabled)).toBeTruthy();
  expect(radio(W.modes.whatsapp).props.accessibilityState.checked).toBe(true);
});

test('a failed read says so and retries', async () => {
  mockApi.onRead(() => Promise.reject(new Error('down')));
  await renderWithQuery(<TeacherChatPanel />);
  expect(await screen.findByText(W.loadError)).toBeTruthy();
  mockApi.reset();
  mockApi.answer('GET', PATH, aTeacherChatView());
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(await screen.findByRole('radio', { name: W.modes.app })).toBeTruthy();
});
