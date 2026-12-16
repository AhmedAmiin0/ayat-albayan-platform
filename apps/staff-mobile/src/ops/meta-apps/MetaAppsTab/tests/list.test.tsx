import { fireEvent, screen } from '@testing-library/react-native';
import { t, ltr } from '@ab/mobile-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { aMetaApp } from '@/ops/meta-apps/meta-apps-fixtures';
import { READER, renderTab } from './meta-apps-tab.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const m = t.metaApps;

beforeEach(() => mockApi.reset());

test('an app shows its name, ids, state, linked count and which secrets are saved', async () => {
  mockApi.answer('GET', '/admin/meta-apps', [aMetaApp()]);
  await renderTab();
  expect(await screen.findByText('Academy app')).toBeTruthy();
  expect(screen.getByRole('header', { name: m.title })).toBeTruthy();
  expect(screen.getByText(m.intro)).toBeTruthy();
  expect(screen.getByText(`${ltr('1234567890')} · ${ltr('v23.0')}`)).toBeTruthy();
  expect(screen.getByText(m.fields.enabled)).toBeTruthy();
  expect(screen.getByText(m.fields.linked.replace('{count}', '2'))).toBeTruthy();
  expect(screen.getByText(`${m.secrets.verify_token}: ${m.secrets.unset}`)).toBeTruthy();
  expect(screen.getByText(`${m.secrets.access_token}: ${m.secrets.set}`)).toBeTruthy();
  expect(screen.getByRole('button', { name: m.actions.add })).toBeTruthy();
  expect(screen.queryByText(m.readOnly)).toBeNull();
});

test('without numbers.manage: the list and the read-only note, nothing to press', async () => {
  mockApi.answer('GET', '/admin/meta-apps', [aMetaApp()]);
  await renderTab(READER);
  expect(await screen.findByText('Academy app')).toBeTruthy();
  expect(screen.getByText(m.readOnly)).toBeTruthy();
  expect(screen.queryAllByRole('button')).toHaveLength(0);
});

test('no apps yet says so', async () => {
  mockApi.answer('GET', '/admin/meta-apps', []);
  await renderTab();
  expect(await screen.findByText(m.empty)).toBeTruthy();
});

test('a failed read says so and retries', async () => {
  mockApi.onRead(byPath(() => Promise.reject(new Error('down'))));
  await renderTab();
  expect(await screen.findByText(m.loadError)).toBeTruthy();
  mockApi.reset();
  mockApi.answer('GET', '/admin/meta-apps', [aMetaApp()]);
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(await screen.findByText('Academy app')).toBeTruthy();
  expect(screen.queryByText(m.loadError)).toBeNull();
});
