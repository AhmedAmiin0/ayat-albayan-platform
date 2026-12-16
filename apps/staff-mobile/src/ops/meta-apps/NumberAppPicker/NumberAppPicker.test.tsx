import type { NumberView } from '@ab/shared';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { pathKey, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { aMetaApp } from '@/ops/meta-apps/meta-apps-fixtures';
import { numbers } from '@/ops/numbers/numbers-fixtures';
import { NumberAppPicker } from './NumberAppPicker';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const p = t.metaApps.picker;
const APP = aMetaApp();
const [main, chat] = numbers;
if (!main || !chat) throw new Error('fixture needs two numbers');
const settle = () => act(() => new Promise((done) => setTimeout(done, 0)));
const radio = (name: string) => screen.findByRole('radio', { name });

async function renderPicker(number: NumberView, permissions?: string[]) {
  const client = createTestQueryClient();
  if (permissions) client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions });
  await renderWithQuery(<NumberAppPicker number={number} />, client);
}

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', '/admin/meta-apps', [APP]);
});

test('a manager links a Meta number to saved settings: only meta_app_id is sent', async () => {
  mockApi.answer('PATCH', '/admin/numbers/num-1', { ...main, meta_app_id: APP.id });
  await renderPicker(main);
  expect(screen.getByLabelText(p.label).props.accessibilityRole).toBe('radiogroup');
  expect((await radio(p.none)).props.accessibilityState).toMatchObject({ checked: true });
  await fireEvent.press(await radio(APP.label));
  await settle();
  expect(mockApi.writes()).toEqual([
    { method: 'PATCH', path: '/admin/numbers/num-1', body: { meta_app_id: APP.id } },
  ]);
});

test('«بدون» unlinks a linked number', async () => {
  mockApi.answer('PATCH', '/admin/numbers/num-1', main);
  await renderPicker({ ...main, meta_app_id: APP.id });
  expect((await radio(APP.label)).props.accessibilityState).toMatchObject({ checked: true });
  await fireEvent.press(await radio(p.none));
  await settle();
  expect(mockApi.writes()).toEqual([
    { method: 'PATCH', path: '/admin/numbers/num-1', body: { meta_app_id: null } },
  ]);
});

test('a refused link says so', async () => {
  mockApi.onWrite(() => Promise.reject(new Error('down')));
  await renderPicker(main);
  await fireEvent.press(await radio(APP.label));
  expect(await screen.findByText(t.metaApps.errors.generic)).toBeTruthy();
});

test('without numbers.manage the linked settings are named, with nothing to pick', async () => {
  await renderPicker({ ...main, meta_app_id: APP.id }, ['settings.read']);
  expect(await screen.findByText(`${p.label}: ${APP.label}`)).toBeTruthy();
  expect(screen.queryAllByRole('radio')).toHaveLength(0);
});

test('a number on another driver has no Facebook settings to pick', async () => {
  await renderPicker(chat);
  await settle();
  expect(screen.queryAllByRole('radio')).toHaveLength(0);
  expect(screen.queryByText(new RegExp(p.label))).toBeNull();
});
