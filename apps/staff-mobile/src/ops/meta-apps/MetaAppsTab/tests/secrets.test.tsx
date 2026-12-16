import { act, fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { aMetaApp } from '@/ops/meta-apps/meta-apps-fixtures';
import { renderTab } from './meta-apps-tab.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const s = t.metaApps.secrets;
const APP = aMetaApp();
const settle = () => act(() => new Promise((done) => setTimeout(done, 0)));
type Name = 'app_secret' | 'verify_token' | 'access_token';
const label = (verb: string, name: Name) => `${verb} — ${s[name]}`;
const button = (verb: string, name: Name) =>
  screen.getByRole('button', { name: label(verb, name) });

beforeEach(async () => {
  mockApi.reset();
  mockApi.answer('GET', '/admin/meta-apps', [APP]);
  await renderTab();
  await fireEvent.press(
    await screen.findByRole('button', { name: `${t.metaApps.actions.edit} — ${APP.label}` }),
  );
});

test('a pasted secret is saved write-only, then the input empties', async () => {
  mockApi.answer('PUT', `/admin/meta-apps/${APP.id}/secrets/verify_token`, APP);
  const input = screen.getByLabelText(s.verify_token);
  expect(input.props.secureTextEntry).toBe(true);
  await fireEvent.changeText(input, ' hook-secret ');
  await fireEvent.press(button(s.save, 'verify_token'));
  await settle();
  expect(mockApi.writes()).toEqual([
    {
      method: 'PUT',
      path: `/admin/meta-apps/${APP.id}/secrets/verify_token`,
      body: { value: 'hook-secret' },
    },
  ]);
  expect(screen.getByLabelText(s.verify_token).props.value).toBe('');
});

test('an empty input saves nothing', async () => {
  await fireEvent.press(button(s.save, 'access_token'));
  await settle();
  expect(mockApi.writes()).toEqual([]);
});

test('«حذف» asks first, then removes a saved secret; one not saved has nothing to remove', async () => {
  mockApi.answer('DELETE', `/admin/meta-apps/${APP.id}/secrets/app_secret`, APP);
  expect(screen.queryByRole('button', { name: label(s.clear, 'verify_token') })).toBeNull();
  await fireEvent.press(button(s.clear, 'app_secret'));
  expect(screen.getByText(s.clearConfirm.replace('{name}', s.app_secret))).toBeTruthy();
  expect(mockApi.writes()).toEqual([]);
  await fireEvent.press(screen.getByRole('button', { name: s.clear }));
  await settle();
  expect(mockApi.writes()).toEqual([
    { method: 'DELETE', path: `/admin/meta-apps/${APP.id}/secrets/app_secret` },
  ]);
});

test('«إلغاء» in the question keeps the secret', async () => {
  await fireEvent.press(button(s.clear, 'app_secret'));
  // The question's cancel comes first; the form's own closes the form.
  const [cancel] = screen.getAllByRole('button', { name: t.metaApps.actions.cancel });
  if (!cancel) throw new Error('the question has no cancel');
  await fireEvent.press(cancel);
  expect(screen.queryByText(s.clearConfirm.replace('{name}', s.app_secret))).toBeNull();
  expect(button(s.clear, 'app_secret')).toBeTruthy();
  expect(mockApi.writes()).toEqual([]);
});

test('a refused save says so', async () => {
  mockApi.onWrite(() => Promise.reject(new Error('down')));
  await fireEvent.changeText(screen.getByLabelText(s.access_token), 'token');
  await fireEvent.press(button(s.save, 'access_token'));
  expect(await screen.findByText(t.metaApps.errors.generic)).toBeTruthy();
});
